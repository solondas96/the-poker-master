import { createDeck, type Card } from './cards';
import { legalActions, liveSeats, nextToAct, type LegalActions } from './betting';
import { awardPots, buildPots } from './pots';
import { compareScores, evaluateHand, type HandRank } from './evaluator';
import { createRng, shuffle } from './rng';
import { firstSeatedFrom, nextSeated, seatedOrderFrom } from './seating';
import type {
  Action,
  ActionInput,
  GameAction,
  GameState,
  HandSeat,
  HandState,
  Player,
  Street,
} from './types';

/**
 * Pure poker state machine. Given a state and an action, returns the next state.
 *
 * Illegal actions return the input state unchanged (the same reference), so the caller can
 * detect a rejected action with `next === state`. Internally the reducer clones the state and
 * mutates the clone. The input is never modified.
 */

export function createGame(
  players: readonly Player[],
  blinds: { readonly small: number; readonly big: number },
  button = 0,
): GameState {
  return {
    players: players.map((p) => ({ ...p })),
    button,
    blinds: { ...blinds },
    handsStarted: 0,
    hand: null,
  };
}

export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_HAND':
      return startHand(state, action.seed);
    case 'PLAYER_ACTION':
      return applyAction(state, action.seat, action.action);
  }
}

/** Re-runs a recorded hand from its seed and action log. The result matches the original exactly. */
export function replayHand(
  initial: GameState,
  seed: string,
  inputs: readonly ActionInput[],
): GameState {
  let state = gameReducer(initial, { type: 'START_HAND', seed });
  for (const input of inputs) {
    state = gameReducer(state, { type: 'PLAYER_ACTION', seat: input.seat, action: input.action });
  }
  return state;
}

/** Chips in the middle right now. Zero once the hand is complete, because the pot has been paid out. */
export function potTotal(hand: HandState): number {
  if (hand.status === 'complete') return 0;
  return hand.seats.reduce((sum, s) => sum + s.totalBet, 0);
}

export function cloneState(state: GameState): GameState {
  const hand = state.hand;
  return {
    players: state.players.map((p) => ({ ...p })),
    button: state.button,
    blinds: { ...state.blinds },
    handsStarted: state.handsStarted,
    hand: hand
      ? {
          ...hand,
          deck: [...hand.deck],
          board: [...hand.board],
          seats: hand.seats.map((s) => ({ ...s, hole: [...s.hole] })),
          pots: hand.pots.map((p) => ({ ...p, eligible: [...p.eligible] })),
          events: [...hand.events],
          inputs: [...hand.inputs],
        }
      : null,
  };
}

function takeCard(deck: Card[]): Card {
  const card = deck.shift();
  if (!card) throw new Error('Deck exhausted');
  return card;
}

function startHand(state: GameState, seed: string): GameState {
  if (state.hand?.status === 'betting') return state;
  const seatedCount = state.players.filter((p) => p.stack > 0).length;
  if (seatedCount < 2) return state;

  // The button rotates after the first hand. The first hand uses the stored button position.
  const button =
    state.handsStarted === 0
      ? firstSeatedFrom(state.players, state.button)
      : nextSeated(state.players, state.button);
  // Heads-up, the button posts the small blind and acts first preflop.
  const sb = seatedCount === 2 ? button : nextSeated(state.players, button);
  const bb = nextSeated(state.players, sb);

  const players = state.players.map((p) => ({ ...p }));
  const deck = shuffle(createDeck(), createRng(seed));
  const seats: HandSeat[] = players.map((p) => ({
    inHand: p.stack > 0,
    hole: [],
    folded: false,
    allIn: false,
    streetBet: 0,
    totalBet: 0,
    actionOpen: false,
  }));

  // Deal one card at a time, starting with the small blind, as at a real table.
  const dealOrder = seatedOrderFrom(players, sb);
  for (let round = 0; round < 2; round++) {
    for (const i of dealOrder) {
      seats[i]?.hole.push(takeCard(deck));
    }
  }

  const hand: HandState = {
    handNumber: state.handsStarted + 1,
    seed,
    button,
    deck,
    board: [],
    street: 'preflop',
    status: 'betting',
    seats,
    toAct: null,
    currentBet: 0,
    lastRaiseSize: state.blinds.big,
    lastAggressor: null,
    pots: [],
    events: [{ kind: 'deal', seats: dealOrder }],
    inputs: [],
  };
  const draft: GameState = {
    players,
    button,
    blinds: { ...state.blinds },
    handsStarted: state.handsStarted + 1,
    hand,
  };

  postBlind(draft, sb, 'small', state.blinds.small);
  postBlind(draft, bb, 'big', state.blinds.big);

  hand.currentBet = seats.reduce((max, s) => (s.inHand ? Math.max(max, s.streetBet) : max), 0);
  for (const s of seats) s.actionOpen = s.inHand && !s.allIn;
  hand.toAct = nextToAct(draft, bb);
  settle(draft);
  return draft;
}

function postBlind(state: GameState, seat: number, blind: 'small' | 'big', amount: number): void {
  const hand = state.hand;
  const player = state.players[seat];
  const s = hand?.seats[seat];
  if (!hand || !player || !s) return;
  // A short stack posts what it has and is all-in.
  const paid = Math.min(amount, player.stack);
  player.stack -= paid;
  s.streetBet += paid;
  s.totalBet += paid;
  if (player.stack === 0) s.allIn = true;
  hand.events.push({ kind: 'blind', seat, blind, amount: paid, allIn: s.allIn });
}

interface Resolved {
  readonly verb: 'fold' | 'check' | 'call' | 'bet' | 'raise';
  /** Street total after the action. */
  readonly to: number;
}

/** Maps a requested action onto a legal one, or null if it is not legal. */
function resolveAction(
  hand: HandState,
  s: HandSeat,
  legal: LegalActions,
  action: Action,
): Resolved | null {
  const cur = hand.currentBet;
  switch (action.type) {
    case 'fold':
      return { verb: 'fold', to: s.streetBet };
    case 'check':
      return legal.canCheck ? { verb: 'check', to: s.streetBet } : null;
    case 'call':
      return legal.canCall ? { verb: 'call', to: Math.min(cur, legal.maxTo) } : null;
    case 'bet': {
      if (!legal.canBet) return null;
      const to = action.to;
      if (to <= 0 || to > legal.maxTo) return null;
      if (to < legal.minTo && to !== legal.maxTo) return null;
      return { verb: 'bet', to };
    }
    case 'raise': {
      if (!legal.canRaise) return null;
      const to = action.to;
      if (to <= cur || to > legal.maxTo) return null;
      if (to < legal.minTo && to !== legal.maxTo) return null;
      return { verb: 'raise', to };
    }
    case 'allIn': {
      const to = legal.maxTo;
      if (to <= cur) return legal.canCall ? { verb: 'call', to } : null;
      if (cur === 0) return { verb: 'bet', to };
      return legal.canRaise ? { verb: 'raise', to } : null;
    }
  }
}

function applyAction(state: GameState, seat: number, action: Action): GameState {
  const legal = legalActions(state, seat);
  if (!legal) return state;

  const draft = cloneState(state);
  const hand = draft.hand;
  const s = hand?.seats[seat];
  if (!hand || !s) return state;

  const resolved = resolveAction(hand, s, legal, action);
  if (!resolved) return state;

  hand.inputs.push({ seat, action });
  if (resolved.verb === 'fold') {
    s.folded = true;
    hand.events.push({
      kind: 'action',
      seat,
      verb: 'fold',
      to: s.streetBet,
      added: 0,
      allIn: s.allIn,
    });
  } else {
    commit(draft, seat, resolved.to, resolved.verb);
  }
  s.actionOpen = false;
  hand.toAct = nextToAct(draft, seat);
  settle(draft);
  return draft;
}

/** Moves a seat's street total up to `to` and updates the betting state. */
function commit(state: GameState, seat: number, to: number, verb: Resolved['verb']): void {
  const hand = state.hand;
  const player = state.players[seat];
  const s = hand?.seats[seat];
  if (!hand || !player || !s) return;

  const added = to - s.streetBet;
  player.stack -= added;
  s.streetBet = to;
  s.totalBet += added;
  if (player.stack === 0) s.allIn = true;

  if (to > hand.currentBet) {
    const increment = to - hand.currentBet;
    // Only a full raise reopens the action for seats that already acted. A short all-in
    // matches or raises the bet but does not reopen raising.
    if (increment >= hand.lastRaiseSize) {
      hand.lastRaiseSize = increment;
      hand.seats.forEach((o, i) => {
        if (i !== seat && o.inHand && !o.folded && !o.allIn) o.actionOpen = true;
      });
    }
    hand.currentBet = to;
    hand.lastAggressor = seat;
  }
  hand.events.push({ kind: 'action', seat, verb, to, added, allIn: s.allIn });
}

/** Runs the hand forward until someone must act, or the hand is over. */
function settle(state: GameState): void {
  const hand = state.hand;
  if (!hand) return;
  for (;;) {
    if (hand.toAct !== null) return;
    const live = liveSeats(state);
    const [only] = live;
    if (live.length === 1 && only !== undefined) {
      awardUncontested(state, only);
      return;
    }
    if (live.length === 0) return;
    if (hand.street === 'river') {
      showdown(state);
      return;
    }
    advanceStreet(state);
    hand.toAct = nextToAct(state, hand.button);
  }
}

function advanceStreet(state: GameState): void {
  const hand = state.hand;
  if (!hand) return;
  takeCard(hand.deck); // burn
  const next: Street =
    hand.street === 'preflop' ? 'flop' : hand.street === 'flop' ? 'turn' : 'river';
  const count = next === 'flop' ? 3 : 1;
  const cards = Array.from({ length: count }, () => takeCard(hand.deck));
  hand.board.push(...cards);
  hand.street = next;
  hand.currentBet = 0;
  hand.lastRaiseSize = state.blinds.big;
  for (const s of hand.seats) {
    s.streetBet = 0;
    s.actionOpen = s.inHand && !s.folded && !s.allIn;
  }
  hand.events.push({ kind: 'street', street: next, cards });
}

function finish(hand: HandState): void {
  hand.status = 'complete';
  hand.toAct = null;
  hand.events.push({ kind: 'handEnd' });
}

/** Everyone else folded. The last seat takes all chips and no cards are revealed. */
function awardUncontested(state: GameState, seat: number): void {
  const hand = state.hand;
  if (!hand) return;
  const total = potTotal(hand);
  const player = state.players[seat];
  if (player) player.stack += total;
  hand.pots = [{ amount: total, eligible: [seat] }];
  hand.events.push({ kind: 'award', seat, amount: total, potIndex: 0, reason: 'uncontested' });
  finish(hand);
}

/** Reveal order: the last aggressor first, then clockwise from there. Without an aggressor, the first live seat left of the button. */
function showOrder(state: GameState, live: readonly number[]): number[] {
  const hand = state.hand;
  if (!hand) return [];
  const n = state.players.length;
  const liveSet = new Set(live);
  const agg = hand.lastAggressor;
  const aggLive = agg !== null && liveSet.has(agg);
  const start = aggLive ? agg : hand.button;
  const offset = aggLive ? 0 : 1;
  const order: number[] = [];
  for (let k = offset; k < n + offset; k++) {
    const i = (start + k) % n;
    if (liveSet.has(i)) order.push(i);
  }
  return order;
}

function showdown(state: GameState): void {
  const hand = state.hand;
  if (!hand) return;
  const live = liveSeats(state);

  const ranks = new Map<number, HandRank>();
  for (const seat of live) {
    const s = hand.seats[seat];
    if (s) ranks.set(seat, evaluateHand([...s.hole, ...hand.board]));
  }

  const pots = buildPots(
    hand.seats.map((s, seat) => ({ seat, total: s.totalBet, folded: s.folded })),
  );
  hand.pots = pots;
  const awards = awardPots(pots, ranks, hand.button, hand.seats.length);

  const winners = new Set(awards.map((a) => a.seat));
  let best: HandRank | null = null;
  for (const seat of showOrder(state, live)) {
    const rank = ranks.get(seat);
    const s = hand.seats[seat];
    if (!rank || !s) continue;
    // A seat shows if it wins anything, or if its hand ties or beats the best shown so far.
    const shows = winners.has(seat) || best === null || compareScores(rank.score, best.score) >= 0;
    if (shows) {
      hand.events.push({
        kind: 'showdown',
        seat,
        cards: [...s.hole],
        label: rank.label,
        category: rank.category,
        best: [...rank.cards],
      });
      if (best === null || compareScores(rank.score, best.score) > 0) best = rank;
    } else {
      hand.events.push({ kind: 'muck', seat });
    }
  }

  for (const a of awards) {
    const player = state.players[a.seat];
    if (player) player.stack += a.amount;
    hand.events.push({
      kind: 'award',
      seat: a.seat,
      amount: a.amount,
      potIndex: a.potIndex,
      reason: a.reason,
    });
  }
  finish(hand);
}
