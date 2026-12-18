import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { applyHand, EMPTY_PROFILE } from '../../stats/profile';
import { useProfile } from '../../store/profile';
import { useTutorial } from '../../store/tutorial';
import { SettingsScreen } from '../Settings';
import { sampleRecord } from './sampleRecord';

describe('SettingsScreen', () => {
  beforeEach(() => {
    useProfile.setState({ ...EMPTY_PROFILE });
    useTutorial.setState({ completed: 3 });
  });

  afterEach(() => {
    cleanup();
  });

  it('resets stats, history, achievements and tutorial progress after confirmation', () => {
    useProfile.setState(applyHand(EMPTY_PROFILE, sampleRecord()));
    render(<SettingsScreen onBack={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Reset progress' }));
    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));

    expect(useProfile.getState().stats.hands).toBe(0);
    expect(useProfile.getState().history).toHaveLength(0);
    expect(useTutorial.getState().completed).toBe(0);
    expect(screen.getByRole('status')).toHaveTextContent('Progress reset');
  });

  it('can cancel a reset without losing anything', () => {
    useProfile.setState(applyHand(EMPTY_PROFILE, sampleRecord()));
    render(<SettingsScreen onBack={() => undefined} />);

    fireEvent.click(screen.getByRole('button', { name: 'Reset progress' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(useProfile.getState().stats.hands).toBe(1);
    expect(useTutorial.getState().completed).toBe(3);
  });
});
