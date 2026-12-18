import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createGame, gameReducer } from '../../../engine/reducer';
import { describeCard } from '../../cards/describe';
import { Table } from '../Table';

function dealt() {
  const players = [
    { id: 'hero', name: 'You', stack: 1000 },
    { id: 'ruth', name: 'Ruth', stack: 1000 },
    { id: 'jett', name: 'Jett', stack: 1000 },
  ];
  const game = createGame(players, { small: 5, big: 10 }, 0);
  return gameReducer(game, { type: 'START_HAND', seed: 'table-test' });
}

describe('Table', () => {
  it('renders every seat with its name and stack', () => {
    render(<Table state={dealt()} heroSeat={0} />);
    expect(screen.getByRole('group', { name: /You, stack/ })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /Ruth, stack/ })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /Jett, stack/ })).toBeInTheDocument();
  });

  it('shows the hero hole cards face up and opponents face down', () => {
    const state = dealt();
    const hero = state.hand?.seats[0]?.hole ?? [];
    render(<Table state={state} heroSeat={0} />);
    for (const card of hero) {
      expect(screen.getByRole('img', { name: describeCard(card) })).toBeInTheDocument();
    }
    expect(screen.getAllByRole('img', { name: 'Face-down card' }).length).toBeGreaterThanOrEqual(4);
  });

  it('reveals every hand when revealAll is set', () => {
    render(<Table state={dealt()} heroSeat={0} revealAll />);
    expect(screen.queryByRole('img', { name: 'Face-down card' })).not.toBeInTheDocument();
  });

  it('shows the pot and the dealer button', () => {
    render(<Table state={dealt()} heroSeat={0} />);
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Dealer button' })).toBeInTheDocument();
  });

  it('labels the board with the community cards dealt so far', () => {
    render(<Table state={dealt()} heroSeat={0} />);
    expect(screen.getByRole('group', { name: 'Board: no cards yet' })).toBeInTheDocument();
  });
});
