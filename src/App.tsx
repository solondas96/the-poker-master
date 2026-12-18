import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { Button, Modal } from './components/ui';
import { TablePreview } from './screens/TablePreview';

type Screen = 'menu' | 'table';

/** Top-level screen switch. Real screens (lobby, stats, settings) arrive in later phases. */
export default function App() {
  // #table opens the table preview directly, which is handy for development and screenshots.
  const [screen, setScreen] = useState<Screen>(() =>
    window.location.hash === '#table' ? 'table' : 'menu',
  );
  const [showRules, setShowRules] = useState(false);
  const closeRules = useCallback(() => {
    setShowRules(false);
  }, []);

  if (screen === 'table') {
    return (
      <TablePreview
        onBack={() => {
          setScreen('menu');
        }}
      />
    );
  }

  return (
    <main className="flex h-full flex-col items-center justify-center gap-8 p-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center"
      >
        <p className="text-xs uppercase tracking-[0.4em] text-gold-base">Play-money hold&apos;em</p>
        <h1 className="mt-2 text-5xl font-bold text-gold-light sm:text-6xl">Royal Flush</h1>
      </motion.div>

      <div className="flex w-full max-w-xs flex-col gap-3">
        <Button
          size="lg"
          onClick={() => {
            setScreen('table');
          }}
        >
          Play
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setShowRules(true);
          }}
        >
          Hand rankings
        </Button>
      </div>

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
    </main>
  );
}
