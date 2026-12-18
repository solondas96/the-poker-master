import { RANKS, type Card, type Rank } from '../engine/cards';
import type { Position } from './position';

/**
 * Preflop hand evaluation: Chen's formula, plus simple opening charts for Easy bots.
 */

/** Canonical name for a starting hand: "AA", "AKs" (suited) or "AKo" (offsuit). */
export function canonicalKey(hole: readonly Card[]): string {
  const [a, b] = sortedHigh(hole);
  if (!a || !b) throw new RangeError('canonicalKey needs two cards');
  const sym = (r: Rank) => RANK_SYMBOL[r];
  if (a.rank === b.rank) return `${sym(a.rank)}${sym(b.rank)}`;
  return `${sym(a.rank)}${sym(b.rank)}${a.suit === b.suit ? 's' : 'o'}`;
}

const RANK_SYMBOL: Record<Rank, string> = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: 'T',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

function sortedHigh(hole: readonly Card[]): [Card | undefined, Card | undefined] {
  const [x, y] = [...hole].sort((p, q) => q.rank - p.rank);
  return [x, y];
}

/** Chen's score for the high card: A=10, K=8, Q=7, J=6, otherwise rank / 2. */
function highCardValue(rank: Rank): number {
  switch (rank) {
    case 14:
      return 10;
    case 13:
      return 8;
    case 12:
      return 7;
    case 11:
      return 6;
    default:
      return rank / 2;
  }
}

/** Gap penalty by number of ranks between the two cards: 0 → 0, 1 → 1, 2 → 2, 3 → 4, 4+ → 5. */
const GAP_PENALTY = [0, 1, 2, 4, 5] as const;

/**
 * Chen formula for two hole cards. Ranges from about -1 (72o) up to 20 (AA).
 * Pairs double the high card (minimum 5). Suited hands get +2. Gaps are penalised, and
 * connected hands below a queen get +1 for straight potential.
 */
export function chenScore(hole: readonly Card[]): number {
  const [hi, lo] = sortedHigh(hole);
  if (!hi || !lo) throw new RangeError('chenScore needs two cards');

  let score = highCardValue(hi.rank);
  if (hi.rank === lo.rank) {
    score = Math.max(score * 2, 5);
  } else {
    if (hi.suit === lo.suit) score += 2;
    const gap = hi.rank - lo.rank - 1;
    score -= GAP_PENALTY[Math.min(gap, 4)] ?? 5;
    if (gap <= 1 && hi.rank < 12) score += 1;
  }
  return Math.ceil(score);
}

/** Minimum Chen score to open-raise from each position. Lower positions open wider. */
export const OPEN_THRESHOLD: Record<Position, number> = {
  EP: 9,
  MP: 8,
  LP: 7,
  BTN: 6,
  SB: 6,
  BB: 99,
};

/** Tokens: "66+" means every pair from 66 up to AA. Other tokens are exact hands. */
function expand(tokens: readonly string[]): Set<string> {
  const out = new Set<string>();
  for (const token of tokens) {
    if (token.endsWith('+')) {
      const base = token.slice(0, -1);
      if (base.length === 2 && base[0] === base[1]) {
        const start = RANKS.findIndex((r) => RANK_SYMBOL[r] === base[0]);
        if (start < 0) throw new RangeError(`Unknown rank in token: ${token}`);
        for (const rank of RANKS.slice(start)) {
          const sym = RANK_SYMBOL[rank];
          out.add(`${sym}${sym}`);
        }
      } else {
        throw new RangeError(`Unsupported chart token: ${token}`);
      }
    } else {
      out.add(token);
    }
  }
  return out;
}

/** Open-raise charts for Easy bots. Hand keys match canonicalKey. */
const CHARTS: Record<'EP' | 'MP' | 'LATE', Set<string>> = {
  EP: expand(['66+', 'AKs', 'AQs', 'AJs', 'ATs', 'KQs', 'KJs', 'QJs', 'JTs', 'AKo', 'AQo']),
  MP: expand([
    '55+',
    'AKs',
    'AQs',
    'AJs',
    'ATs',
    'A9s',
    'KQs',
    'KJs',
    'KTs',
    'QJs',
    'QTs',
    'JTs',
    'T9s',
    '98s',
    '87s',
    'AKo',
    'AQo',
    'AJo',
    'KQo',
  ]),
  LATE: expand([
    '22+',
    'A2s',
    'A3s',
    'A4s',
    'A5s',
    'A6s',
    'A7s',
    'A8s',
    'A9s',
    'ATs',
    'AJs',
    'AQs',
    'AKs',
    'K2s',
    'K9s',
    'KTs',
    'KJs',
    'KQs',
    'Q9s',
    'QTs',
    'QJs',
    'J8s',
    'JTs',
    'T8s',
    'T9s',
    '97s',
    '98s',
    '86s',
    '87s',
    '75s',
    '76s',
    '65s',
    'ATo',
    'AJo',
    'AQo',
    'AKo',
    'KJo',
    'KQo',
    'QJo',
  ]),
};

/** Chart for a position. SB and BB use the late chart, since they mostly act late postflop. */
export function chartFor(position: Position): Set<string> {
  switch (position) {
    case 'EP':
      return CHARTS.EP;
    case 'MP':
      return CHARTS.MP;
    default:
      return CHARTS.LATE;
  }
}

export function inOpenChart(position: Position, hole: readonly Card[]): boolean {
  return chartFor(position).has(canonicalKey(hole));
}

/** Premium hands that are worth re-raising a raise with. */
export const PREMIUM_KEYS: ReadonlySet<string> = new Set(['AA', 'KK', 'QQ', 'AKs', 'AKo']);
