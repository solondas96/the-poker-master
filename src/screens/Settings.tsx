import { useState } from 'react';
import { Button, Choice, Modal, Toggle } from '../components/ui';
import { CARD_BACKS, FELTS, type CardBackName, type FeltName } from '../design/themes';
import { useProfile } from '../store/profile';
import { type GameSpeed, useSettings } from '../store/settings';
import { useTutorial } from '../store/tutorial';

export interface SettingsScreenProps {
  readonly onBack: () => void;
}

const SPEED_LABEL: Record<GameSpeed, string> = { normal: 'Normal', fast: 'Fast', turbo: 'Turbo' };

function Section({
  title,
  children,
}: {
  readonly title: string;
  readonly children: React.ReactNode;
}) {
  return (
    <section aria-label={title} className="glass space-y-4 p-4 sm:p-5">
      <h2 className="text-lg text-gold-light">{title}</h2>
      {children}
    </section>
  );
}

/** Every player-facing option: sound, game speed, display and progress. Changes apply straight away. */
export function SettingsScreen({ onBack }: SettingsScreenProps) {
  const s = useSettings();
  const [confirmReset, setConfirmReset] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const resetProgress = () => {
    useProfile.getState().reset();
    useTutorial.getState().reset();
    setConfirmReset(false);
    setStatus('Progress reset. Stats, history, achievements and tutorial progress are cleared.');
  };

  return (
    <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-5 p-4 sm:p-6">
      <header className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← Lobby
        </Button>
        <h1 className="text-2xl text-gold-light">Settings</h1>
        <span className="w-16" aria-hidden />
      </header>

      <Section title="Sound">
        <Toggle label="Sound effects" checked={s.sfxOn} onChange={s.setSfxOn} />
        <div className="flex items-center gap-3">
          <label htmlFor="sfx-volume" className="w-32 text-sm text-ink-secondary">
            Effects volume
          </label>
          <input
            id="sfx-volume"
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(s.sfxVolume * 100)}
            disabled={!s.sfxOn}
            onChange={(e) => {
              s.setSfxVolume(Number(e.target.value) / 100);
            }}
            className="flex-1 accent-gold-base disabled:opacity-40"
          />
          <span className="w-10 text-right text-sm text-ink-secondary">
            {Math.round(s.sfxVolume * 100)}%
          </span>
        </div>
        <Toggle label="Lounge music" checked={s.musicOn} onChange={s.setMusicOn} />
      </Section>

      <Section title="Game">
        <Choice<GameSpeed>
          label="Game speed"
          options={['normal', 'fast', 'turbo']}
          value={s.speed}
          format={(v) => SPEED_LABEL[v]}
          onChange={s.setSpeed}
        />
        <Toggle
          label="Vibration on your actions and wins"
          checked={s.haptics}
          onChange={s.setHaptics}
        />
        <Toggle
          label="Table reactions after big bot pots"
          checked={s.reactions}
          onChange={s.setReactions}
        />
      </Section>

      <Section title="Display and accessibility">
        <Toggle label="Reduce motion" checked={s.reducedMotion} onChange={s.setReducedMotion} />
        <Toggle
          label="Four-colour deck (each suit has its own colour)"
          checked={s.fourColour}
          onChange={s.setFourColour}
        />
        <Choice<CardBackName>
          label="Card back"
          options={Object.keys(CARD_BACKS) as CardBackName[]}
          value={s.cardBack}
          format={(v) => CARD_BACKS[v].label}
          onChange={s.setCardBack}
        />
        <Choice<FeltName>
          label="Table felt"
          options={Object.keys(FELTS) as FeltName[]}
          value={s.felt}
          format={(v) => FELTS[v].label}
          onChange={s.setFelt}
        />
        <div className="flex justify-end">
          <Button variant="ghost" size="sm" onClick={s.resetSettings}>
            Restore default settings
          </Button>
        </div>
      </Section>

      <Section title="Progress">
        <p className="text-sm text-ink-secondary">
          Stats, hand history, achievements and tutorial progress are saved on this device.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="danger"
            onClick={() => {
              setConfirmReset(true);
            }}
          >
            Reset progress
          </Button>
          {status && (
            <p role="status" className="text-sm text-ink-secondary">
              {status}
            </p>
          )}
        </div>
      </Section>

      <Modal
        open={confirmReset}
        onClose={() => {
          setConfirmReset(false);
        }}
        title="Reset all progress?"
      >
        <p className="text-ink-secondary">
          This clears your stats, hand history, achievements and tutorial progress. It cannot be
          undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button
            variant="ghost"
            onClick={() => {
              setConfirmReset(false);
            }}
          >
            Cancel
          </Button>
          <Button variant="danger" onClick={resetProgress}>
            Reset
          </Button>
        </div>
      </Modal>
    </div>
  );
}
