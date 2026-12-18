import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Button, Modal, Toast, Toggle, Tooltip } from './components/ui';
import type { ToastTone } from './components/ui';

/**
 * Phase 1 shell: a placeholder main menu that exercises the design system.
 * Real screens (table, lobby, stats) arrive in later phases.
 */
export default function App() {
  const [showRules, setShowRules] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null);

  const closeRules = useCallback(() => {
    setShowRules(false);
  }, []);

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
            setToast({ message: 'Table coming in phase 4', tone: 'gold' });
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
        <Tooltip label="Toggles table sound effects">
          <div className="glass flex items-center justify-between px-4 py-3">
            <span className="text-sm text-ink-secondary">Sound</span>
            <Toggle label="Sound effects" checked={soundOn} onChange={setSoundOn} />
          </div>
        </Tooltip>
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

      <Toast message={toast?.message ?? null} tone={toast?.tone ?? 'neutral'} />
    </main>
  );
}
