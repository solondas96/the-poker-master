export interface ChoiceProps<T extends string | number> {
  readonly label: string;
  readonly options: readonly T[];
  readonly value: T;
  readonly format: (v: T) => string;
  readonly onChange: (v: T) => void;
}

/** A row of mutually exclusive choices. Each button announces whether it is pressed. */
export function Choice<T extends string | number>({
  label,
  options,
  value,
  format,
  onChange,
}: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o)}
          type="button"
          aria-pressed={o === value}
          onClick={() => {
            onChange(o);
          }}
          className={
            o === value
              ? 'rounded-pill border border-gold-base bg-gold-base/20 px-4 py-2 text-sm font-semibold text-gold-light'
              : 'rounded-pill border border-night-600 px-4 py-2 text-sm text-ink-secondary hover:text-ink-primary'
          }
        >
          {format(o)}
        </button>
      ))}
    </div>
  );
}
