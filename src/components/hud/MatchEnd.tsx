import { payoutFor, prizePool } from '../../modes/blinds';
import { ordinal } from '../../modes/match';
import { Button, Modal } from '../ui';

export interface MatchEndProps {
  readonly open: boolean;
  /** The hero's finishing place. */
  readonly place: number;
  readonly size: number;
  readonly onLobby: () => void;
  readonly onAgain: () => void;
}

/** Shown when a Sit & Go is over: the hero's finishing place and any prize. */
export function MatchEnd({ open, place, size, onLobby, onAgain }: MatchEndProps) {
  const prize = payoutFor(place, size);
  return (
    <Modal open={open} onClose={onLobby} title="Sit & Go over">
      <div className="space-y-3 text-center">
        <p className="text-4xl font-bold text-gold-light">{ordinal(place)} place</p>
        <p className="text-ink-secondary">
          {prize > 0
            ? `You win ${prize.toLocaleString('en-US')} of the ${prizePool(size).toLocaleString('en-US')} chip prize pool.`
            : `The top three share the ${prizePool(size).toLocaleString('en-US')} chip prize pool.`}
        </p>
        <p className="text-xs text-ink-muted">Play money only. Prizes are not paid out.</p>
        <div className="flex justify-center gap-3 pt-2">
          <Button variant="ghost" onClick={onLobby}>
            Lobby
          </Button>
          <Button onClick={onAgain}>Play again</Button>
        </div>
      </div>
    </Modal>
  );
}
