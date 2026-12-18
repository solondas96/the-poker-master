import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createGame, gameReducer } from '../../../engine/reducer';
import type { GameState } from '../../../engine/types';
import { STARTING_STACK, useGameStore } from '../../../store/game';
import { ActionBar } from '../ActionBar';

function headsUp(seed = 'bar-test'): GameState {
  const players = [
    { id: 'hero', name: 'You', stack: STARTING_STACK },
    { id: 'ruth', name: 'Ruth', stack: STARTING_STACK },
  ];
  return gameReducer(createGame(players, { small: 5, big: 10 }, 0), { type: 'START_HAND', seed });
}

beforeEach(() => {
  useGameStore.setState({ game: headsUp(), preAction: null, heroDeadline: null, log: [] });
});

describe('ActionBar', () => {
  it('offers call, raise and fold on the hero turn', () => {
    render(<ActionBar />);
    expect(screen.getByRole('button', { name: 'Call 5' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Raise to/ })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Fold' })).toBeEnabled();
  });

  it('shows the bet slider and the preset buttons', () => {
    render(<ActionBar />);
    expect(screen.getByRole('slider', { name: 'Bet amount' })).toBeInTheDocument();
    for (const label of ['Min', '½ Pot', '¾ Pot', 'Pot', 'All-in']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
  });

  it('clicking Call sends the call to the engine', async () => {
    render(<ActionBar />);
    await userEvent.click(screen.getByRole('button', { name: 'Call 5' }));
    expect(useGameStore.getState().log.at(-1)).toBe('You call 5');
  });

  it('a preset sets the raise amount, then Raise sends it', async () => {
    render(<ActionBar />);
    await userEvent.click(screen.getByRole('button', { name: 'Min' }));
    await userEvent.click(screen.getByRole('button', { name: /Raise to 20/ }));
    expect(useGameStore.getState().log.at(-1)).toBe('You raise to 20');
  });

  it('F folds from the keyboard', async () => {
    render(<ActionBar />);
    await userEvent.keyboard('f');
    expect(useGameStore.getState().game.hand?.status).toBe('complete');
  });

  it('typing an exact amount in the box is used for the raise', () => {
    render(<ActionBar />);
    const box = screen.getByRole('spinbutton', { name: 'Exact amount' });
    fireEvent.change(box, { target: { value: '45' } });
    fireEvent.click(screen.getByRole('button', { name: /Raise to 45/ }));
    expect(useGameStore.getState().log.at(-1)).toBe('You raise to 45');
  });

  it('shows the pre-action choices and toggles them', async () => {
    render(<ActionBar />);
    const pressed = screen.getByRole('button', { name: 'Call Any' });
    expect(pressed).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(pressed);
    expect(useGameStore.getState().preAction).toBe('callAny');
  });

  it('shows who the hero is waiting for when it is not their turn', () => {
    useGameStore.getState().heroAct({ type: 'call' });
    render(<ActionBar />);
    expect(screen.getByText('Waiting for Ruth…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Fold' })).not.toBeInTheDocument();
  });
});
