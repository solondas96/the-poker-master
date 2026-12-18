import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { legalActions } from '../../engine/betting';
import { gameReducer, createGame } from '../../engine/reducer';
import { makeRecord } from '../../stats/record';
import { applyHand, EMPTY_PROFILE } from '../../stats/profile';
import { useProfile } from '../../store/profile';
import { StatsScreen } from '../Stats';

/** A real hand played by check-or-call, so the record has genuine events and a replayable seed. */
function sampleRecord() {
  const start = createGame(
    [1, 2, 3].map((n) => ({ id: `p${String(n)}`, name: `P${String(n)}`, stack: 1000 })),
    { small: 5, big: 10 },
    0,
  );
  let g = gameReducer(start, { type: 'START_HAND', seed: 'screen-test' });
  for (let i = 0; i < 300 && g.hand?.status === 'betting'; i++) {
    const seat = g.hand.toAct;
    if (seat === null) break;
    const legal = legalActions(g, seat);
    if (!legal) break;
    g = gameReducer(g, { type: 'PLAYER_ACTION', seat, action: { type: legal.canCheck ? 'check' : 'call' } });
  }
  const record = makeRecord(start, g, 'cash', Date.parse('2026-01-01'), 7);
  if (!record) throw new Error('no record');
  return record;
}

describe('StatsScreen', () => {
  beforeEach(() => {
    useProfile.setState({ ...EMPTY_PROFILE });
  });

  afterEach(() => {
    cleanup();
  });

  it('shows the empty state before any hands are played', () => {
    render(<StatsScreen onBack={() => undefined} />);
    expect(screen.getByText(/No hands yet/)).toBeInTheDocument();
  });

  it('lists recorded hands and opens a replay of one of them', () => {
    const record = sampleRecord();
    useProfile.setState(applyHand(EMPTY_PROFILE, record));
    render(<StatsScreen onBack={() => undefined} />);

    expect(screen.getByText('Hands')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Replay' }));
    expect(screen.getByText(`Hand ${record.handNumber.toString()} replay`)).toBeInTheDocument();
  });
});
