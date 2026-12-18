import { lazy, Suspense, useCallback, useState } from 'react';
import { HandRankings } from './components/rankings/HandRankings';
import { TabBar, type Tab } from './components/nav/TabBar';
import { DEFAULT_CASH, type TableConfig } from './modes/config';
import { Lobby } from './screens/Lobby';
import { SettingsScreen } from './screens/Settings';
import { LESSONS, TUTORIAL_CONFIG } from './tutorial/lessons';
import { useGameStore } from './store/game';
import { useTutorial } from './store/tutorial';

type Screen = 'lobby' | 'game' | 'stats' | 'settings' | 'tutorial';

// Screens that are not needed on first load are fetched when first opened.
const GameScreen = lazy(() =>
  import('./screens/GameScreen').then((m) => ({ default: m.GameScreen })),
);
const StatsScreen = lazy(() => import('./screens/Stats').then((m) => ({ default: m.StatsScreen })));

function ScreenFallback() {
  return <p className="p-6 text-center text-callout text-ink-secondary">Loading…</p>;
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

  const openLearn = () => {
    startLesson(Math.min(useTutorial.getState().completed, LESSONS.length - 1));
  };

  // The tab bar belongs to the top-level screens. Table and lesson screens are full-screen.
  const tab: Tab | null =
    screen === 'lobby'
      ? 'play'
      : screen === 'stats'
        ? 'stats'
        : screen === 'settings'
          ? 'settings'
          : null;

  const selectTab = (t: Tab) => {
    if (t === 'learn') openLearn();
    else if (t === 'play') setScreen('lobby');
    else setScreen(t);
  };

  const lobby = () => {
    setScreen('lobby');
  };

  let content: React.ReactNode;
  if (screen === 'stats') {
    content = <StatsScreen />;
  } else if (screen === 'settings') {
    content = <SettingsScreen />;
  } else if (screen === 'game') {
    content = <GameScreen onBack={lobby} />;
  } else if (screen === 'tutorial' && LESSONS[lessonIndex]) {
    const lesson = LESSONS[lessonIndex];
    const isLast = lessonIndex === LESSONS.length - 1;
    content = (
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
  } else {
    content = (
      <Lobby
        onPlay={play}
        onRules={() => {
          setShowRules(true);
        }}
      />
    );
  }

  return (
    <>
      {content}
      {tab && <TabBar active={tab} onSelect={selectTab} />}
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
