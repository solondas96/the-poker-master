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
        'relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-pill transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-40',
        checked ? 'bg-gold-base' : 'bg-night-600',
      )}
    >
      <motion.span
        aria-hidden
        className={cn('absolute h-[27px] w-[27px] rounded-pill bg-white shadow-card')}
        animate={{ x: checked ? 22 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
      />
    </button>
  );
}
