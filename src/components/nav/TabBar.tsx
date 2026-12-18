import { Icon, type IconName } from '../ui/Icon';
import { cn } from '../ui/cn';

export type Tab = 'play' | 'learn' | 'stats' | 'settings';

const TABS: readonly { readonly id: Tab; readonly label: string; readonly icon: IconName }[] = [
  { id: 'play', label: 'Play', icon: 'play' },
  { id: 'learn', label: 'Learn', icon: 'tutorial' },
  { id: 'stats', label: 'Stats', icon: 'stats' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

export interface TabBarProps {
  readonly active: Tab;
  readonly onSelect: (tab: Tab) => void;
}

/** The bottom navigation bar shown on the top-level screens. The active tab is marked for assistive technology. */
export function TabBar({ active, onSelect }: TabBarProps) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-night-900/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-2xl"
    >
      <ul className="mx-auto flex max-w-md justify-around px-2 pt-2 pb-2">
        {TABS.map((t) => {
          const selected = t.id === active;
          return (
            <li key={t.id}>
              <button
                type="button"
                aria-current={selected ? 'page' : undefined}
                onClick={() => {
                  onSelect(t.id);
                }}
                className={cn(
                  'flex min-w-16 flex-col items-center gap-1 rounded-md px-3 py-1 text-caption font-medium transition-colors',
                  selected ? 'text-gold-base' : 'text-ink-secondary hover:text-ink-primary',
                )}
              >
                <Icon name={t.icon} size={24} />
                <span>{t.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
