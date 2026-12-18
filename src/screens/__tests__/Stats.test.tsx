import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyHand, EMPTY_PROFILE } from '../../stats/profile';
import { useProfile } from '../../store/profile';
import { StatsScreen } from '../Stats';
import { sampleRecord } from './sampleRecord';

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
