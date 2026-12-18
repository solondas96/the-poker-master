import { describe, expect, it } from 'vitest';
import { parseCard } from '../../../engine/cards';
import { describeCard, isRedSuit, RANK_LABEL, SUIT_SYMBOL } from '../describe';

describe('describeCard', () => {
  it('spells out the rank and suit for screen readers', () => {
    expect(describeCard(parseCard('Ah'))).toBe('Ace of hearts');
    expect(describeCard(parseCard('Td'))).toBe('Ten of diamonds');
    expect(describeCard(parseCard('2s'))).toBe('Two of spades');
  });

  it('labels ranks the way a card is printed', () => {
    expect(RANK_LABEL[10]).toBe('10');
    expect(RANK_LABEL[14]).toBe('A');
  });

  it('shows suits with symbols and marks red suits', () => {
    expect(SUIT_SYMBOL.s).toBe('♠');
    expect(isRedSuit('h')).toBe(true);
    expect(isRedSuit('c')).toBe(false);
  });
});
