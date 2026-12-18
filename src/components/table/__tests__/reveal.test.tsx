import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { parseCard } from '../../../engine/cards';
import { CommunityCards } from '../CommunityCards';
import { EquityBars } from '../EquityBars';

const board = ['2c', '7d', '9h', 'Js', 'Kc'].map(parseCard);

describe('board reveal and highlights', () => {
  afterEach(() => {
    cleanup();
  });

  it('shows only the revealed cards and says so in the label', () => {
    render(<CommunityCards board={board} visibleCount={2} />);
    const group = screen.getByRole('group');
    expect(group).toHaveAttribute('aria-label', 'Board: Two of clubs, Seven of diamonds');
    expect(within(group).getAllByRole('img')).toHaveLength(2);
  });

  it('keeps the marked best cards and leaves the rest visible', () => {
    render(<CommunityCards board={board} marks={['dim', 'best', 'best', 'dim', 'best']} />);
    expect(within(screen.getByRole('group')).getAllByRole('img')).toHaveLength(5);
  });
});

describe('equity bars', () => {
  afterEach(() => {
    cleanup();
  });

  it('gives each contender a meter with its percentage', () => {
    render(
      <EquityBars
        entries={[
          { seat: 0, name: 'You', share: 0.62, isHero: true },
          { seat: 2, name: 'Ruth', share: 0.38, isHero: false },
        ]}
      />,
    );
    expect(screen.getByRole('meter', { name: 'You chance to win' })).toHaveAttribute(
      'aria-valuenow',
      '62',
    );
    expect(screen.getByRole('meter', { name: 'Ruth chance to win' })).toHaveAttribute(
      'aria-valuenow',
      '38',
    );
  });
});
