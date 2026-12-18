import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { newTable, useGameStore } from '../../store/game';
import { useSettings } from '../../store/settings';
import { GameScreen } from '../GameScreen';

beforeEach(() => {
  useGameStore.setState({ game: newTable(), preAction: null, heroDeadline: null, log: [] });
  useSettings.setState({ speed: 'turbo' });
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('GameScreen', () => {
  it('deals a hand on mount and the bots play without the hero', async () => {
    render(<GameScreen onBack={() => undefined} />);
    expect(useGameStore.getState().game.hand).not.toBeNull();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });

    const log = useGameStore.getState().log;
    expect(log.some((line) => !line.startsWith('You'))).toBe(true);
    expect(log.length).toBeGreaterThan(3);
  });

  it('shows the controls and the table', () => {
    render(<GameScreen onBack={() => undefined} />);
    expect(screen.getByRole('region', { name: 'Poker table' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Your actions' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Game speed' })).toBeInTheDocument();
  });
});
