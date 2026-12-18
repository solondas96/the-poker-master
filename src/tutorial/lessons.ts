import { chenScore } from '../bots/preflop';
import type { Card } from '../engine/cards';
import { legalActions } from '../engine/betting';
import { evaluateHand } from '../engine/evaluator';
import { potTotal } from '../engine/reducer';
import type { GameState } from '../engine/types';
import { DEFAULT_CASH, type TableConfig } from '../modes/config';

/** The hero is always seat 0. The tutorial is heads-up, with the hero on the button. */
const HERO = 0;

export const TUTORIAL_CONFIG: TableConfig = { ...DEFAULT_CASH, size: 2 };

export interface Lesson {
  readonly id: string;
  readonly title: string;
  /** Fixed deal, so each lesson plays the same way every time. */
  readonly seed: string;
  readonly intro: string;
  /** Advice for the hero's current decision, or a summary once the hand is over. */
  readonly advice: (game: GameState) => string | null;
}

function startingHandAdvice(hole: readonly Card[]): string {
  const score = chenScore(hole);
  const rating =
    score >= 12
      ? 'a strong hand. Raising is a good default.'
      : score >= 7
        ? 'playable, but not one to put a lot of chips in against a raise.'
        : 'weak. Folding is usually right unless checking is free.';
  return `Starting hand score ${String(Math.round(score))} (Chen formula, higher is better): ${rating}`;
}

function toCallAdvice(game: GameState): string | null {
  const legal = legalActions(game, HERO);
  const hand = game.hand;
  if (!legal || !hand) return null;
  if (legal.toCall === 0) return 'Nothing to call. Checking costs nothing.';
  const pot = potTotal(hand);
  const odds = Math.round((legal.toCall / (pot + legal.toCall)) * 100);
  return `To call ${legal.toCall.toLocaleString('en-US')} into a pot of ${pot.toLocaleString('en-US')}, you need to win about ${String(odds)}% of the time for the call to break even.`;
}

export const LESSONS: readonly Lesson[] = [
  {
    id: 'the-table',
    title: 'Lesson 1: The table',
    seed: 'tutorial-table',
    intro:
      'Each hand, the small and big blinds are posted. The dealer button (D) moves clockwise every hand. Your controls are at the bottom: fold, check or call, and raise.',
    advice: (game) => (game.hand?.toAct === HERO ? 'Your turn. Choose an action below.' : null),
  },
  {
    id: 'hand-strength',
    title: 'Lesson 2: Hand strength',
    seed: 'tutorial-strength',
    intro:
      'Before the flop, judge your two cards. After the flop, the question is what the best five-card hand is right now.',
    advice: (game) => {
      const hand = game.hand;
      const hero = hand?.seats[HERO];
      if (!hand || !hero || hand.toAct !== HERO) return null;
      if (hand.board.length === 0) return startingHandAdvice(hero.hole);
      const best = evaluateHand([...hero.hole, ...hand.board]);
      return `Your best hand right now: ${best.label}.`;
    },
  },
  {
    id: 'pot-odds',
    title: 'Lesson 3: Pot odds',
    seed: 'tutorial-odds',
    intro:
      'A call is worth it when you win often enough to pay for it. Compare the price with how often your hand wins.',
    advice: (game) => (game.hand?.toAct === HERO ? toCallAdvice(game) : null),
  },
  {
    id: 'checking-betting',
    title: 'Lesson 4: Checking and betting',
    seed: 'tutorial-check',
    intro:
      'Checking passes the action without putting in chips. Betting puts pressure on other players, and it can win the pot straight away.',
    advice: (game) => {
      const legal = game.hand?.toAct === HERO ? legalActions(game, HERO) : null;
      if (!legal) return null;
      return legal.canCheck
        ? 'You can check for free. Bet only if you want to build the pot or push someone out.'
        : 'Someone has bet. Fold, call, or raise based on how strong you are.';
    },
  },
  {
    id: 'showdown',
    title: 'Lesson 5: The showdown',
    seed: 'tutorial-showdown',
    intro:
      'When more than one player is left after the last betting round, everyone shows their cards. Each player makes the best five-card hand from their two cards and the five on the board. The best hand wins the pot.',
    advice: (game) => {
      if (game.hand?.status !== 'complete') return null;
      return 'The hand is over. Look at the result above to see who won and with what hand.';
    },
  },
];
