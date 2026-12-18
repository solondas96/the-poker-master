/** The dealer button. A small gold disc that marks the button position. */
export function DealerButton({ className = '' }: { readonly className?: string }) {
  return (
    <span
      aria-label="Dealer button"
      role="img"
      className={`flex h-6 w-6 items-center justify-center rounded-full border border-night-900 bg-gradient-to-b from-gold-light to-gold-base text-caption font-bold text-night-900 shadow-panel ${className}`}
    >
      D
    </span>
  );
}
