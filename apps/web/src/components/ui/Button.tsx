import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * The application's only button.
 *
 * Consolidating it guarantees that every action shares the same hit area,
 * focus ring, disabled treatment and loading behaviour, previously each page
 * hand-rolled its own, so keyboard focus was visible in some places and not
 * others, and "saving" states varied per screen.
 *
 * Press feedback is a 0.97 scale over 100ms. It is the cheapest way to make an
 * interface feel like it is actually listening, and it is the one animation
 * here that fires on every single interaction, so it has to be fast.
 *
 * Ember shape: a pill. A trailing icon sits in its own circle flush with the
 * right edge and nudges forward on hover, so the arrow reads as the action.
 */

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-contrast shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_10px_24px_-12px_rgba(12,12,13,0.6)] hover:bg-primary-hover active:bg-primary-active',
  // Ink text on the signal orange: white on it fails AA (2.9:1), ink clears 6.3:1.
  accent:
    'bg-accent text-accent-contrast shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_30px_-10px_rgba(255,90,31,0.6)] hover:bg-accent-hover',
  secondary:
    'bg-surface text-text-primary shadow-[inset_0_0_0_1px_var(--color-border-strong)] hover:bg-surface-hover',
  ghost: 'bg-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary',
  danger: 'bg-danger text-white hover:brightness-[0.93] active:brightness-[0.88]',
  link: 'bg-transparent text-primary underline decoration-primary/30 underline-offset-[3px] hover:decoration-primary p-0 h-auto',
};

/**
 * Heights meet the 44px minimum touch target at `md` and above. `sm` is for
 * dense desktop toolbars only, never for a primary action on mobile.
 */
const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-11 px-5 text-base gap-2',
  lg: 'h-[50px] px-6 text-md gap-2.5',
};

/** With a trailing icon the circle sits flush, so the right padding shrinks. */
const ICON_PAD: Record<ButtonSize, string> = { sm: 'pr-1', md: 'pr-1.5', lg: 'pr-1.5' };
const ICON_CIRCLE: Record<ButtonSize, string> = { sm: 'h-6 w-6', md: 'h-8 w-8', lg: 'h-[38px] w-[38px]' };
const ICON_FILL: Record<ButtonVariant, string> = {
  primary: 'bg-white/[0.13]',
  accent: 'bg-black/[0.08]',
  secondary: 'bg-background',
  ghost: 'bg-primary/[0.06]',
  danger: 'bg-white/20',
  link: '',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Shows a spinner and blocks input without changing the button's width. */
  isLoading?: boolean;
  /** Icon rendered before the label. Decorative, give the button real text. */
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  fullWidth?: boolean;
}

/**
 * Sized to the current font, so it lines up optically with the label rather
 * than sitting a fraction high the way a fixed-height spinner does.
 */
function Spinner(): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      className="h-[1em] w-[1em] shrink-0 animate-spin rounded-full border-[1.5px] border-current border-t-transparent opacity-80"
    />
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    isLoading = false,
    leadingIcon,
    trailingIcon,
    fullWidth = false,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
  },
  ref,
) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      // Tells assistive tech the control is busy rather than simply broken.
      aria-busy={isLoading || undefined}
      className={cn(
        'group inline-flex items-center justify-center whitespace-nowrap rounded-full font-medium tracking-tight',
        // Named properties, never `all`: transitioning `all` animates layout
        // properties by accident and costs frames on a low-end phone.
        'transition-[background-color,border-color,color,transform,filter] duration-fast ease-out',
        'active:scale-[0.97] active:duration-instant',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        'disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none',
        VARIANTS[variant],
        variant === 'link' ? '' : SIZES[size],
        variant !== 'link' && trailingIcon && !isLoading && ICON_PAD[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {isLoading ? <Spinner /> : leadingIcon}
      {children}
      {!isLoading && trailingIcon && variant !== 'link' && (
        <span
          aria-hidden="true"
          className={cn(
            'ml-1 inline-flex shrink-0 items-center justify-center rounded-full',
            'transition-transform duration-slow ease-drawer group-hover:translate-x-0.5',
            ICON_CIRCLE[size],
            ICON_FILL[variant],
          )}
        >
          {trailingIcon}
        </span>
      )}
      {!isLoading && variant === 'link' && trailingIcon}
    </button>
  );
});
