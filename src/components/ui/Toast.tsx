import { AnimatePresence, motion } from 'framer-motion';
import { cn } from './cn';

export type ToastTone = 'neutral' | 'success' | 'danger' | 'gold';

export interface ToastProps {
  message: string | null;
  tone?: ToastTone;
}

const toneClasses: Record<ToastTone, string> = {
  neutral: 'text-ink-primary',
  success: 'text-status-success',
  danger: 'text-status-danger',
  gold: 'text-gold-light',
};

/** Non-blocking status message. Announced politely to screen readers via role="status". */
export function Toast({ message, tone = 'neutral' }: ToastProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-6 z-[60] flex justify-center px-4">
      <AnimatePresence>
        {message && (
          <motion.div
            key={message}
            role="status"
            aria-live="polite"
            className={cn('glass px-5 py-3 text-sm font-medium', toneClasses[tone])}
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
