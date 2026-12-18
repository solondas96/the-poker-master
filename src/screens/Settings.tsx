import { useState } from 'react';
import { Button, Choice, GroupedSection, Modal, Row, Toggle } from '../components/ui';
import { CARD_BACKS, FELTS, type CardBackName, type FeltName } from '../design/themes';
import { useProfile } from '../store/profile';
import { type GameSpeed, useSettings } from '../store/settings';
import { useTutorial } from '../store/tutorial';

const SPEED_LABEL: Record<GameSpeed, string> = { normal: 'Normal', fast: 'Fast', turbo: 'Turbo' };

/** Every player-facing option, grouped the way platform settings lists are. Changes apply straight away. */
export function SettingsScreen() {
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
    <main className="mx-auto flex min-h-full w-full max-w-xl flex-col gap-6 px-4 pb-28 pt-8 sm:pt-12">
      <h1 className="px-1 text-large-title text-ink-primary">Settings</h1>

      <GroupedSection title="Sound">
        <Row label="Sound effects">
          <Toggle label="Sound effects" checked={s.sfxOn} onChange={s.setSfxOn} />
        </Row>
        <Row label="Effects volume">
          <div className="flex items-center gap-3">
            <input
              id="sfx-volume"
              aria-label="Effects volume"
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(s.sfxVolume * 100)}
              disabled={!s.sfxOn}
              onChange={(e) => {
                s.setSfxVolume(Number(e.target.value) / 100);
              }}
              className="w-40 accent-gold-base disabled:opacity-40"
            />
            <span className="w-10 text-right text-subhead text-ink-secondary">
              {Math.round(s.sfxVolume * 100)}%
            </span>
          </div>
        </Row>
        <Row label="Lounge music">
          <Toggle label="Lounge music" checked={s.musicOn} onChange={s.setMusicOn} />
        </Row>
      </GroupedSection>

      <GroupedSection title="Game">
        <Row label="Speed" description="How quickly bots act">
          <Choice<GameSpeed>
            label="Game speed"
            options={['normal', 'fast', 'turbo']}
            value={s.speed}
            format={(v) => SPEED_LABEL[v]}
            onChange={s.setSpeed}
          />
        </Row>
        <Row label="Vibration" description="On your actions and wins">
          <Toggle
            label="Vibration on your actions and wins"
            checked={s.haptics}
            onChange={s.setHaptics}
          />
        </Row>
        <Row label="Table reactions" description="Emoji after big bot pots">
          <Toggle
            label="Table reactions after big bot pots"
            checked={s.reactions}
            onChange={s.setReactions}
          />
        </Row>
      </GroupedSection>

      <GroupedSection title="Display and accessibility">
        <Row label="Reduce motion">
          <Toggle label="Reduce motion" checked={s.reducedMotion} onChange={s.setReducedMotion} />
        </Row>
        <Row label="Four-colour deck" description="Each suit has its own colour">
          <Toggle
            label="Four-colour deck (each suit has its own colour)"
            checked={s.fourColour}
            onChange={s.setFourColour}
          />
        </Row>
        <Row label="Card back" stacked>
          <Choice<CardBackName>
            label="Card back"
            options={Object.keys(CARD_BACKS) as CardBackName[]}
            value={s.cardBack}
            format={(v) => CARD_BACKS[v].label}
            onChange={s.setCardBack}
          />
        </Row>
        <Row label="Table felt" stacked>
          <Choice<FeltName>
            label="Table felt"
            options={Object.keys(FELTS) as FeltName[]}
            value={s.felt}
            format={(v) => FELTS[v].label}
            onChange={s.setFelt}
          />
        </Row>
        <Row label="Defaults">
          <Button variant="secondary" size="sm" onClick={s.resetSettings}>
            Restore defaults
          </Button>
        </Row>
      </GroupedSection>

      <GroupedSection
        title="Progress"
        footer="Stats, hand history, achievements and tutorial progress are saved on this device."
      >
        <Row label="Start again">
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              setConfirmReset(true);
            }}
          >
            Reset progress
          </Button>
        </Row>
      </GroupedSection>

      {status && (
        <p role="status" className="px-1 text-subhead text-ink-secondary">
          {status}
        </p>
      )}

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
    </main>
  );
}
