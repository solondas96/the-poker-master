import { cn } from './cn';

export interface ChoiceProps<T extends string | number> {
  readonly label: string;
  readonly options: readonly T[];
  readonly value: T;
  readonly format: (v: T) => string;
  readonly onChange: (v: T) => void;
}

/** A segmented control: one choice at a time, shown as a tray with a raised selection. */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  format,
  onChange,
}: ChoiceProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex max-w-full rounded-md bg-night-700 p-0.5"
    >
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          aria-pressed={o === value}
          onClick={() => {
            onChange(o);
          }}
          className={cn(
            'min-h-8 flex-1 whitespace-nowrap rounded-[9px] px-3 py-1.5 text-subhead font-medium transition-colors',
            o === value
              ? 'bg-night-600 text-ink-primary shadow-card'
              : 'text-ink-secondary hover:text-ink-primary',
          )}
        >
          {format(o)}
        </button>
      ))}
    </div>
  );
}
