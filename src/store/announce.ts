import { cardToString, type Card } from '../engine/cards';
import type { HandEvent, HandState, Player, Street } from '../engine/types';

export interface Speaker {
  readonly name: string;
  readonly isHero: boolean;
}

export type SpeakerOf = (seat: number) => Speaker;

/** Builds a speaker lookup from the table's players. The hero is addressed as "You". */
export function speakerOf(players: readonly Player[], heroSeat: number): SpeakerOf {
  return (seat) => {
    const player = players[seat];
    return {
      name: seat === heroSeat ? 'You' : (player?.name ?? `Seat ${String(seat + 1)}`),
      isHero: seat === heroSeat,
    };
  };
}

/** Subject plus verb: "Ruth folds" or "You fold". Hero verbs take the base form. */
function say(s: Speaker, base: string, third: string): string {
  return `${s.name} ${s.isHero ? base : third}`;
}

const STREET_NAME: Record<Street, string> = {
  preflop: 'Preflop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
};

export function describeCards(cards: readonly Card[]): string {
  return cards.map(cardToString).join(' ');
}

/** One plain-English line per event: the live log and the screen-reader announcements. */
export function describeEvents(events: readonly HandEvent[], speaker: SpeakerOf): string[] {
  const lines: string[] = [];
  for (const e of events) {
    switch (e.kind) {
      case 'blind':
        lines.push(
          `${say(speaker(e.seat), 'post', 'posts')} ${e.blind} blind ${String(e.amount)}${e.allIn ? ' (all-in)' : ''}`,
        );
        break;
      case 'deal':
        lines.push('New hand dealt.');
        break;
      case 'action': {
        const who = speaker(e.seat);
        const allIn = e.allIn && e.verb !== 'fold' && e.verb !== 'check' ? ' (all-in)' : '';
        switch (e.verb) {
          case 'fold':
            lines.push(say(who, 'fold', 'folds'));
            break;
          case 'check':
            lines.push(say(who, 'check', 'checks'));
            break;
          case 'call':
            lines.push(`${say(who, 'call', 'calls')} ${String(e.added)}${allIn}`);
            break;
          case 'bet':
            lines.push(`${say(who, 'bet', 'bets')} ${String(e.to)}${allIn}`);
            break;
          case 'raise':
            lines.push(`${say(who, 'raise', 'raises')} to ${String(e.to)}${allIn}`);
            break;
        }
        break;
      }
      case 'street':
        lines.push(`${STREET_NAME[e.street]}: ${describeCards(e.cards)}`);
        break;
      case 'showdown':
        lines.push(`${say(speaker(e.seat), 'show', 'shows')} ${e.label}`);
        break;
      case 'muck':
        lines.push(say(speaker(e.seat), 'muck', 'mucks'));
        break;
      case 'award': {
        const who = speaker(e.seat);
        if (e.reason === 'uncalled') {
          lines.push(`${say(who, 'collect', 'collects')} ${String(e.amount)} back (uncalled)`);
        } else {
          lines.push(`${say(who, 'win', 'wins')} ${String(e.amount)}`);
        }
        break;
      }
      case 'handEnd':
        lines.push('Hand over.');
        break;
    }
  }
  return lines;
}

/** Result lines for a finished hand: each winner with their total and, if shown, their hand. */
export function summarizeResult(hand: HandState, speaker: SpeakerOf): string[] {
  const totals = new Map<number, number>();
  for (const e of hand.events) {
    if (e.kind === 'award') totals.set(e.seat, (totals.get(e.seat) ?? 0) + e.amount);
  }
  const labels = new Map<number, string>();
  for (const e of hand.events) {
    if (e.kind === 'showdown') labels.set(e.seat, e.label);
  }
  return [...totals].map(([seat, amount]) => {
    const label = labels.get(seat);
    return `${say(speaker(seat), 'win', 'wins')} ${String(amount)}${label ? ` with ${label}` : ''}`;
  });
}
