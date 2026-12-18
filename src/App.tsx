import { lazy, Suspense, useCallback, useState } from 'react';
import { HandRankings } from './components/rankings/HandRankings';
import { DEFAULT_CASH, type TableConfig } from './modes/config';
import { Lobby } from './screens/Lobby';
import { LESSONS, TUTORIAL_CONFIG } from './tutorial/lessons';
import { useGameStore } from './store/game';
import { useTutorial } from './store/tutorial';

type Screen = 'lobby' | 'game' | 'stats' | 'settings' | 'tutorial';

// Screens the player may not open in a session load on demand, which keeps the first download small.
const GameScreen = lazy(() =>
  import('./screens/GameScreen').then((m) => ({ default: m.GameScreen })),
);
const StatsScreen = lazy(() => import('./screens/Stats').then((m) => ({ default: m.StatsScreen })));
const SettingsScreen = lazy(() =>
  import('./screens/Settings').then((m) => ({ default: m.SettingsScreen })),
);

function ScreenFallback() {
  return <p className="p-6 text-center text-ink-secondary">Loading…</p>;
}

/** The screen switch. The hash shortcuts #table and #tutorial open a screen straight away, for development and screenshots. */
function Screens() {
  const [screen, setScreen] = useState<Screen>(() => {
    if (window.location.hash === '#table') {
      useGameStore.getState().setupTable(DEFAULT_CASH);
      return 'game';
    }
    if (window.location.hash === '#tutorial') {
      useGameStore.getState().setupTable(TUTORIAL_CONFIG);
      return 'tutorial';
    }
    return 'lobby';
  });
  const [lessonIndex, setLessonIndex] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const closeRules = useCallback(() => {
    setShowRules(false);
  }, []);

  const play = useCallback((config: TableConfig) => {
    useGameStore.getState().setupTable(config);
    setScreen('game');
  }, []);

  const startLesson = useCallback((index: number) => {
    useGameStore.getState().setupTable(TUTORIAL_CONFIG);
    setLessonIndex(index);
    setScreen('tutorial');
  }, []);

  const lobby = () => {
    setScreen('lobby');
  };

  if (screen === 'stats') return <StatsScreen onBack={lobby} />;
  if (screen === 'settings') return <SettingsScreen onBack={lobby} />;
  if (screen === 'game') return <GameScreen onBack={lobby} />;

  if (screen === 'tutorial') {
    const lesson = LESSONS[lessonIndex];
    if (lesson) {
      const isLast = lessonIndex === LESSONS.length - 1;
      return (
        <GameScreen
          key={lesson.id}
          onBack={lobby}
          lesson={lesson}
          isLastLesson={isLast}
          onNextLesson={() => {
            useTutorial.getState().markDone(lessonIndex);
            if (isLast) setScreen('lobby');
            else startLesson(lessonIndex + 1);
          }}
        />
      );
    }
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
        onSettings={() => {
          setScreen('settings');
        }}
        onTutorial={() => {
          startLesson(Math.min(useTutorial.getState().completed, LESSONS.length - 1));
        }}
      />
      <HandRankings open={showRules} onClose={closeRules} />
    </>
  );
}

export default function App() {
  return (
    <Suspense fallback={<ScreenFallback />}>
      <Screens />
    </Suspense>
  );
}
