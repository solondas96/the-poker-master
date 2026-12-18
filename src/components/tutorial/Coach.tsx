export interface CoachProps {
  readonly title: string;
  readonly intro: string;
  /** Advice for the current decision. Null when there is none to give. */
  readonly advice: string | null;
}

/** The tutorial's guide: what the lesson is about, and what to think about right now. */
export function Coach({ title, intro, advice }: CoachProps) {
  return (
    <section aria-label="Tutorial coach" className="glass mx-auto w-full max-w-xl space-y-2 p-4">
      <p className="text-xs uppercase tracking-widest text-gold-base">{title}</p>
      <p className="text-sm text-ink-secondary">{intro}</p>
      {advice && (
        <p aria-live="polite" className="text-sm font-semibold text-gold-light">
          {advice}
        </p>
      )}
    </section>
  );
}
