import { cn } from '@/lib/utils';
import type { KeyboardEvent } from 'react';

/**
 * Segmented filter for switching a view between mutually exclusive states.
 *
 * Ember: a segmented track. The active tab is a white pill lifted out of a
 * faint ink track, which says "you are here" without competing with the ink
 * primary button. Counts sit beside the label so the user can see where the
 * work is before committing to a click.
 */

export interface TabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function Tabs<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: readonly TabOption<T>[];
  value: T;
  onChange: (next: T) => void;
  /** Names the group for assistive tech, e.g. "Filter orders by status". */
  label: string;
  className?: string;
}): React.JSX.Element {
  function navigate(event: KeyboardEvent<HTMLButtonElement>, position: number): void {
    const count = options.length;
    const targets: Record<string, number> = { ArrowLeft: (position + count - 1) % count,
      ArrowRight: (position + 1) % count, Home: 0, End: count - 1 };
    const next = targets[event.key];
    if (next === undefined || !options[next]) return;
    event.preventDefault();
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
    onChange(options[next].value);
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'flex w-max max-w-full gap-0.5 overflow-x-auto rounded-full bg-primary/[0.05] p-1',
        // Hide the horizontal scrollbar on the mobile tab strip; the overflow
        // is already signalled by a partially visible tab at the edge.
        '[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        className,
      )}
    >
      {options.map((option, position) => {
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onKeyDown={(event) => navigate(event, position)}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative min-h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-sm font-medium',
              'transition-[background-color,color,box-shadow] duration-fast ease-out',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
              isActive
                ? 'bg-surface text-text-primary shadow-[0_1px_2px_rgba(12,12,13,0.06),0_4px_12px_-6px_rgba(12,12,13,0.18)]'
                : 'text-text-secondary [@media(hover:hover)and(pointer:fine)]:hover:text-text-primary',
            )}
          >
            <span className="flex items-center gap-1.5">
              {option.label}
              {option.count !== undefined && option.count > 0 ? (
                <span
                  className={cn(
                    'fd-figure rounded-full px-1.5 py-px text-2xs font-semibold',
                    isActive ? 'bg-primary text-primary-contrast' : 'bg-primary/[0.06] text-text-muted',
                  )}
                >
                  {option.count}
                </span>
              ) : null}
            </span>

          </button>
        );
      })}
    </div>
  );
}
