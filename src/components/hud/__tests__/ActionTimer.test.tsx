import { describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { ActionTimer } from '../ActionTimer';

describe('ActionTimer', () => {
  it('renders nothing when there is no deadline', () => {
    render(<ActionTimer deadline={null} onExpire={() => undefined} />);
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
  });

  it('counts down and reports the seconds left', () => {
    render(
      <ActionTimer deadline={Date.now() + 12_000} totalMs={20_000} onExpire={() => undefined} />,
    );
    expect(screen.getByRole('timer')).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/seconds to act/),
    );
  });

  it('calls onExpire once when the deadline passes', () => {
    vi.useFakeTimers();
    const onExpire = vi.fn();
    render(<ActionTimer deadline={Date.now() + 500} totalMs={20_000} onExpire={onExpire} />);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(onExpire).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
