import { motion } from 'framer-motion';
import { cn } from './cn';

export interface ToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** Accessible on/off switch (role="switch"). Spring-animated knob. */
export function Toggle({ checked, onChange, label, disabled = false }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => {
        onChange(!checked);
      }}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-pill border transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-40',
        checked ? 'border-gold-base bg-gold-base/30' : 'border-white/15 bg-white/10',
      )}
    >
      <motion.span
        aria-hidden
        className={cn(
          'absolute h-5 w-5 rounded-pill shadow',
          checked ? 'bg-gold-light' : 'bg-ink-secondary',
        )}
        animate={{ x: checked ? 24 : 4 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      />
    </button>
  );
}
