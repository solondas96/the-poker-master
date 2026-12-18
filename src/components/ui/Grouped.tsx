import type { ReactNode } from 'react';
import { cn } from './cn';

/** An inset group of rows, in the style of platform settings lists. */
export function GroupedSection({
  title,
  footer,
  children,
}: {
  readonly title?: string | undefined;
  readonly footer?: string | undefined;
  readonly children: ReactNode;
}) {
  return (
    <section aria-label={title} className="space-y-2">
      {title && (
        <h2 className="px-4 text-footnote uppercase tracking-wide text-ink-secondary">{title}</h2>
      )}
      <div className="divide-y divide-white/[0.08] overflow-hidden rounded-lg bg-night-800">
        {children}
      </div>
      {footer && <p className="px-4 text-footnote text-ink-secondary">{footer}</p>}
    </section>
  );
}

export interface RowProps {
  readonly label: string;
  readonly description?: string;
  /** Put the control under the label, for controls too wide to sit beside it. */
  readonly stacked?: boolean;
  readonly children?: ReactNode;
  readonly className?: string;
}

/** One line in a grouped section: a label, an optional note, and a control on the right (or below). */
export function Row({ label, description, stacked = false, children, className }: RowProps) {
  return (
    <div
      className={cn(
        'flex min-h-11 gap-4 px-4 py-2.5',
        stacked ? 'flex-col items-stretch' : 'items-center justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-body text-ink-primary">{label}</p>
        {description && <p className="text-footnote text-ink-secondary">{description}</p>}
      </div>
      {children}
    </div>
  );
}
