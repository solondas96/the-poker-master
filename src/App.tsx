import { useCallback, useState } from 'react';
import { Button, Modal } from './components/ui';
import { DEFAULT_CASH, type TableConfig } from './modes/config';
import { GameScreen } from './screens/GameScreen';
import { Lobby } from './screens/Lobby';
import { StatsScreen } from './screens/Stats';
import { useGameStore } from './store/game';

type Screen = 'lobby' | 'game' | 'stats';

/** Top-level screen switch. Stats, settings and tutorial screens arrive in later phases. */
export default function App() {
  // #table opens a cash game straight away, which is handy for development and screenshots.
  const [screen, setScreen] = useState<Screen>(() => {
    if (window.location.hash !== '#table') return 'lobby';
    useGameStore.getState().setupTable(DEFAULT_CASH);
    return 'game';
  });
  const [showRules, setShowRules] = useState(false);
  const closeRules = useCallback(() => {
    setShowRules(false);
  }, []);

  const play = useCallback((config: TableConfig) => {
    useGameStore.getState().setupTable(config);
    setScreen('game');
  }, []);

  if (screen === 'stats') {
    return (
      <StatsScreen
        onBack={() => {
          setScreen('lobby');
        }}
      />
    );
  }

  if (screen === 'game') {
    return (
      <GameScreen
        onBack={() => {
          setScreen('lobby');
        }}
      />
    );
  }

  return (
    <>
      <Lobby
        onPlay={play}
        onRules={() => {
          setShowRules(true);
        }}
        onStats={() => {
          setScreen('stats');
        }}
      />

      <Modal open={showRules} onClose={closeRules} title="Hand rankings">
        <ol className="space-y-1 text-ink-secondary">
          <li>Royal Flush</li>
          <li>Straight Flush</li>
          <li>Four of a Kind</li>
          <li>Full House</li>
          <li>Flush</li>
          <li>Straight</li>
          <li>Three of a Kind</li>
          <li>Two Pair</li>
          <li>One Pair</li>
          <li>High Card</li>
        </ol>
        <div className="mt-6 flex justify-end">
          <Button variant="ghost" onClick={closeRules}>
            Close
          </Button>
        </div>
      </Modal>
    </>
  );
}
