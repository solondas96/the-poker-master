import { useId, useState, type ReactElement, cloneElement } from 'react';

export interface TooltipProps {
  label: string;
  children: ReactElement<{ 'aria-describedby'?: string }>;
}

/** Shows a label on hover or keyboard focus. The label is also linked via aria-describedby. */
export function Tooltip({ label, children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => {
        setOpen(true);
      }}
      onMouseLeave={() => {
        setOpen(false);
      }}
      onFocus={() => {
        setOpen(true);
      }}
      onBlur={() => {
        setOpen(false);
      }}
    >
      {cloneElement(children, { 'aria-describedby': id })}
      {open && (
        <span
          id={id}
          role="tooltip"
          className="glass pointer-events-none absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap px-2 py-1 text-xs text-ink-primary"
        >
          {label}
        </span>
      )}
    </span>
  );
}
