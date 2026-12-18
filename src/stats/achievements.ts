import type { Stats } from './aggregate';

export interface Achievement {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly met: (s: Stats) => boolean;
}

export const ACHIEVEMENTS: readonly Achievement[] = [
  { id: 'first-pot', title: 'First Pot', description: 'Win a hand.', met: (s) => s.handsWon >= 1 },
  { id: 'ten-wins', title: 'Regular', description: 'Win 10 hands.', met: (s) => s.handsWon >= 10 },
  {
    id: 'hundred-hands',
    title: 'Grinder',
    description: 'Play 100 hands.',
    met: (s) => s.hands >= 100,
  },
  {
    id: 'big-pot',
    title: 'Big Pot',
    description: 'Win a pot of 500 chips or more.',
    met: (s) => s.biggestWin >= 500,
  },
  {
    id: 'straight',
    title: 'Straight Shooter',
    description: 'Show down a straight or better.',
    met: (s) => s.straightOrBetter >= 1,
  },
  {
    id: 'all-in-win',
    title: 'Cool Under Fire',
    description: 'Win a hand after going all-in.',
    met: (s) => s.allInWins >= 1,
  },
  { id: 'sng-win', title: 'Champion', description: 'Win a Sit & Go.', met: (s) => s.sngFirst >= 1 },
  {
    id: 'sng-money',
    title: 'In the Money',
    description: 'Finish in the top three of a Sit & Go.',
    met: (s) => s.sngTopThree >= 1,
  },
];

/** Achievement ids that the stats now meet but that are not yet unlocked. */
export function newlyUnlocked(s: Stats, unlocked: Readonly<Record<string, number>>): string[] {
  return ACHIEVEMENTS.filter((a) => unlocked[a.id] === undefined && a.met(s)).map((a) => a.id);
}
