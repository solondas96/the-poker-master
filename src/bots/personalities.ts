/**
 * Bot personalities shape how a bot plays. Difficulty sets how well it plays. The two are
 * independent: a Rock on Hard still plays tight, but it makes better decisions than a Rock on Easy.
 */

export type PersonalityId = 'rock' | 'nit' | 'maniac' | 'callingStation' | 'shark' | 'regular';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Personality {
  readonly id: PersonalityId;
  readonly label: string;
  /** 0 = very tight, 1 = very loose. Widens or narrows which hands the bot plays. */
  readonly looseness: number;
  /** 0 = passive (calls and checks), 1 = aggressive (bets and raises). */
  readonly aggression: number;
  /** Base chance of a bluff when the situation allows one. */
  readonly bluffRate: number;
  readonly description: string;
}

export const PERSONALITIES: Record<PersonalityId, Personality> = {
  rock: {
    id: 'rock',
    label: 'Rock',
    looseness: 0.2,
    aggression: 0.35,
    bluffRate: 0.04,
    description: 'Plays only premium hands and rarely bluffs.',
  },
  nit: {
    id: 'nit',
    label: 'Nit',
    looseness: 0.05,
    aggression: 0.25,
    bluffRate: 0.02,
    description: 'Folds almost everything before the flop.',
  },
  maniac: {
    id: 'maniac',
    label: 'Maniac',
    looseness: 0.92,
    aggression: 0.92,
    bluffRate: 0.4,
    description: 'Plays nearly every hand and bets at every opportunity.',
  },
  callingStation: {
    id: 'callingStation',
    label: 'Calling Station',
    looseness: 0.85,
    aggression: 0.12,
    bluffRate: 0.02,
    description: 'Calls far too often and almost never raises.',
  },
  shark: {
    id: 'shark',
    label: 'Shark',
    looseness: 0.3,
    aggression: 0.82,
    bluffRate: 0.2,
    description: 'Selective and aggressive. Punishes weakness.',
  },
  regular: {
    id: 'regular',
    label: 'Regular',
    looseness: 0.5,
    aggression: 0.5,
    bluffRate: 0.12,
    description: 'A balanced player with no strong leaks.',
  },
};

export interface BotIdentity {
  readonly name: string;
  readonly personality: PersonalityId;
  readonly difficulty: Difficulty;
}

/** Fictional bot names. Avatars are generated from initials, so no real person is depicted. */
export const BOT_ROSTER: readonly BotIdentity[] = [
  { name: 'Ruth', personality: 'rock', difficulty: 'medium' },
  { name: 'Edwin', personality: 'nit', difficulty: 'hard' },
  { name: 'Jett', personality: 'maniac', difficulty: 'easy' },
  { name: 'Bea', personality: 'callingStation', difficulty: 'easy' },
  { name: 'Viktor', personality: 'shark', difficulty: 'hard' },
  { name: 'Kai', personality: 'regular', difficulty: 'medium' },
  { name: 'Mona', personality: 'shark', difficulty: 'medium' },
  { name: 'Oscar', personality: 'maniac', difficulty: 'hard' },
];

export interface AvatarSpec {
  readonly initials: string;
  /** Two hues for the gradient, in degrees. */
  readonly hueFrom: number;
  readonly hueTo: number;
}

/** Stable gradient avatar derived from the name. */
export function avatarFor(name: string): AvatarSpec {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const hueFrom = hash % 360;
  return {
    initials: name.slice(0, 2).toUpperCase(),
    hueFrom,
    hueTo: (hueFrom + 48) % 360,
  };
}

/** Personality shift applied to a threshold. A loose bot lowers its requirement, a tight bot raises it. */
export function looseShift(personality: Personality, scale: number): number {
  return Math.round((personality.looseness - 0.5) * scale);
}
