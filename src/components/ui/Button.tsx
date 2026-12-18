import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-gold-base text-night-900 hover:brightness-110 active:brightness-95',
  secondary: 'bg-night-700 text-ink-primary hover:bg-night-600',
  danger: 'bg-status-danger text-white hover:brightness-110',
  ghost: 'bg-transparent text-gold-base hover:bg-white/5',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-subhead',
  md: 'h-11 px-5 text-callout',
  lg: 'h-12 px-6 text-headline',
};

/**
 * Primary interactive element. Uses a spring lift on hover and a squeeze on press.
 * Motion is disabled automatically under prefers-reduced-motion via MotionConfig in main.tsx.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className, disabled, type = 'button', children, ...rest },
  ref,
) {
  const motionProps: HTMLMotionProps<'button'> = disabled
    ? {}
    : {
        whileHover: { y: -2, transition: { type: 'spring', stiffness: 400, damping: 22 } },
        whileTap: { scale: 0.96 },
      };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...motionProps}
      // framer-motion's event typings clash with DOM handlers; the props are compatible at runtime.
      {...(rest as unknown as HTMLMotionProps<'button'>)}
    >
      {children}
    </motion.button>
  );
});
