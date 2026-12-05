import { useCallback, useState, type ReactNode, type Ref } from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Btn, Chip, EmLogo, Icon, LineChart, type BtnKind, type IconName } from '@/components/ember/kit';
import { cn } from '@/lib/utils';
import '@/styles/ember/auth.css';

/**
 * Shared chrome for every unauthenticated screen (sign in, register, password
 * reset, staff invite, email check), built to the approved sign-in and
 * register mocks: the form on the left, an ink panel on the right that shows
 * what the desk looks like once it is running.
 */

/** The sign-in panel: a shop's morning, as the owner finds it. Illustration, not data. */
const TAKINGS = [2100, 2600, 2300, 3100, 2900, 3600, 3300, 3900, 3500, 4200, 3800, 4500, 4300, 4820];

function SignInArt(): React.JSX.Element {
  return (
    <>
      <div className="top">
        <span className="eyebrow"><b />Your shop, while you were away</span>
        <span className="mono">08:00 → 10:12</span>
      </div>
      <div className="card c1">
        <div className="hd">Takings today <Chip tone="done">Paid 19 of 23</Chip></div>
        <div className="big num"><sup>GHS</sup>4,820<span>.00</span></div>
        <div className="chart"><LineChart values={TAKINGS} width={380} height={78} id="auth-takings" /></div>
      </div>
      <div className="card c2">
        <div className="who"><Avatar name="Kwame Mensah" size={30} tone={0} /><div>Kwame Mensah<small>WhatsApp · answered by the assistant</small></div></div>
        <div className="bub">Do you still have the black sneakers in 42?</div>
        <div className="bub me">Yes, 3 pairs left at GHS 380. Delivery to East Legon is GHS 25. Shall I send a payment link?</div>
      </div>
      <div className="card c3">
        <span className="ok"><Icon name="check" size={18} sw={2} /></span>
        <div><b>Order #1042 paid</b><small>GHS 405.00 · MTN MoMo</small></div>
      </div>
      <div className="copy"><h2>Every chat, order and cedi. <span>One desk, whoever is on shift.</span></h2></div>
    </>
  );
}

/** The register panel: the six setup steps the owner is about to walk through. */
const STEPS: [string, string, string?][] = [
  ['Choose how you work', 'Retail and online sales'],
  ['Confirm business details', 'Your business name and contact details.'],
  ['Add products and prices', 'Give your team current prices and stock.', 'Next'],
  ['Set hours and customer terms', 'Delivery zones, returns and opening hours.'],
  ['Customer messaging', 'Connect the WhatsApp number customers use.', 'Optional'],
  ['Online payments', 'Paystack, for Mobile Money and cards.', 'Optional'],
];

function RegisterArt(): React.JSX.Element {
  return (
    <>
      <div className="list"><div className="core">
        <div className="hd"><b>Your first afternoon</b><span className="mono">2 OF 6</span></div>
        <div className="bar"><i /></div>
        {STEPS.map(([title, why, tag], i) => {
          const state = i < 2 ? 'done' : i === 2 ? 'now' : '';
          return (
            <div key={title} className={cn('st', state)}>
              <span className="dot mono">{state === 'done' ? <Icon name="check" size={14} sw={2.2} /> : i + 1}</span>
              <div><b>{title}</b><small>{why}</small></div>
              {tag && <Chip tone={tag === 'Next' ? 'sig' : 'proc'}>{tag}</Chip>}
            </div>
          );
        })}
      </div></div>
      <div className="copy"><h2>Six steps, one afternoon. <span>Then the assistant takes the first order.</span></h2></div>
    </>
  );
}

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  /** Secondary action shown under the form, e.g. a link to sign up. */
  footer?: ReactNode;
  /** A small pill above the title, as on the register mock. */
  eyebrow?: string;
  /** Which right-hand panel to show. Register has its own. */
  variant?: 'signin' | 'register';
}

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
  eyebrow,
  variant = 'signin',
}: AuthShellProps): React.JSX.Element {
  return (
    <div className={cn('em-page em-auth', variant === 'register' && 'reg')}>
      <section className="form">
        <Link to="/" className="home" aria-label="Flowdesk home"><EmLogo size={28} text={19} /></Link>
        <main className="mid">
          {eyebrow && <span className="eyebrow"><b />{eyebrow}</span>}
          <h1>{title}</h1>
          <p className="lede">{subtitle}</p>
          {children}
          {footer && <p className="alt">{footer}</p>}
        </main>
        <footer className="foot">
          <span>&copy; {new Date().getFullYear()} Flowdesk</span>
          <span><Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link></span>
        </footer>
      </section>
      <section className="art" aria-hidden="true">
        <div className="gridbg" />
        <div className="glow" />
        {variant === 'register' ? <RegisterArt /> : <SignInArt />}
      </section>
    </div>
  );
}

interface AuthFieldProps {
  id: string;
  label: string;
  type: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  /** Colours the hint green, for "long enough" and the like. */
  hintGood?: boolean;
  /** Field-level validation message, announced to assistive tech. */
  error?: string | undefined;
  /**
   * Validate when the field loses focus, not on every keystroke.
   *
   * Checking as someone types tells them their email is invalid before they
   * have finished typing it, which is hostile. The caller re-validates on
   * change only once a field has already errored, so a correction clears the
   * message immediately.
   */
  onBlur?: () => void;
  /** Lets a failed submit move focus to the first field that failed. */
  // `Ref`, not `RefObject`: it is what the DOM `ref` prop actually accepts, so
  // it takes both a `useRef` object and a callback ref.
  inputRef?: Ref<HTMLInputElement>;
  inputMode?: 'text' | 'email' | 'tel' | 'numeric';
  /** Icon at the start of the box, as in the mocks. */
  icon?: IconName;
  /** Text fixed at the start of the box, e.g. a country code. */
  prefix?: string;
  /** Right side of the label row: a quiet note or a link. */
  labelEnd?: ReactNode;
  /** Shown under the box, e.g. the password strength bar. */
  below?: ReactNode;
}

export function AuthField({
  id,
  label,
  type,
  value,
  onChange,
  autoComplete,
  placeholder,
  required,
  hint,
  hintGood,
  error,
  onBlur,
  inputRef,
  inputMode,
  icon,
  prefix,
  labelEnd,
  below,
}: AuthFieldProps): React.JSX.Element {
  // The hint is not rendered while an error is showing, so it is only named
  // for assistive tech when it exists.
  const showHint = Boolean(hint) && !error;
  const hintId = showHint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined;

  const isPassword = type === 'password';
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="f">
      <div className="lb">
        <label htmlFor={id}>{label}</label>
        {labelEnd}
      </div>

      <div className={cn('in', error && 'err')}>
        {icon && <Icon name={icon} size={18} />}
        {prefix && <span className="cc">{prefix}</span>}
        <input
          id={id}
          name={id}
          ref={inputRef}
          type={isPassword && revealed ? 'text' : type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          inputMode={inputMode}
          autoComplete={autoComplete}
          placeholder={placeholder}
          // Autocorrect on an email or phone field turns a valid address into
          // a red squiggle and, on iOS, sometimes into a different address.
          spellCheck={type === 'email' || type === 'tel' || type === 'password' ? false : undefined}
          autoCapitalize={type === 'email' || type === 'tel' ? 'none' : undefined}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(prefix && 'mono')}
        />

        {/*
          Show/hide, on the one field where typing is blind. Out of the tab
          order so email → password → submit stays three stops; it resets to
          hidden on every mount, so a revealed password never survives a
          navigation.
        */}
        {isPassword && (
          <button
            type="button"
            className="end"
            onClick={() => setRevealed((shown) => !shown)}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            tabIndex={-1}
          >
            <Icon name="eye" size={18} />
          </button>
        )}
      </div>

      {below}

      {error && <p id={errorId} role="alert" className="msg bad">{error}</p>}
      {showHint && <p id={hintId} className={cn('msg', hintGood && 'good')}>{hint}</p>}
    </div>
  );
}

/**
 * One message per field, absent when the field is fine.
 *
 * Spelt out rather than written `Partial<Record<K, string>>` because this
 * project builds with `exactOptionalPropertyTypes`, under which those two are
 * not the same type: validators here return `string | undefined`, and a whole
 * form's result is an object literal with a key per field, so `undefined` has
 * to be sayable.
 */
export type FieldErrors<K extends string> = { [P in K]?: string | undefined };

/**
 * Validation that waits until someone has finished typing.
 *
 * A field is only judged when it loses focus AND has something in it, so
 * tabbing through an empty form raises nothing and "you left this blank" is
 * saved for submit. Once a field has failed, it is re-checked on every
 * keystroke, so the message disappears the moment it stops being true.
 */
export function useFieldErrors<K extends string>(
  validate: (field: K, value: string) => string | undefined,
): {
  errors: FieldErrors<K>;
  handleBlur: (field: K, value: string) => void;
  handleChange: (field: K, value: string) => void;
  setErrors: (next: FieldErrors<K>) => void;
  clear: (field: K) => void;
} {
  const [errors, setErrors] = useState<FieldErrors<K>>({});

  const handleBlur = useCallback(
    (field: K, value: string) => {
      if (value.trim() === '') return;
      const message = validate(field, value);
      setErrors((current) => ({ ...current, [field]: message }));
    },
    [validate],
  );

  const handleChange = useCallback(
    (field: K, value: string) => {
      setErrors((current) => {
        if (!current[field]) return current;
        return { ...current, [field]: validate(field, value) };
      });
    },
    [validate],
  );

  const clear = useCallback((field: K) => {
    setErrors((current) => ({ ...current, [field]: undefined }));
  }, []);

  return { errors, handleBlur, handleChange, setErrors, clear };
}

/**
 * Splits a server error into the field it belongs to and the rest.
 *
 * The API returns validation failures as "email: must be an email;
 * password: too short", so each part can go under the field it is about.
 * Anything unattributable stays form-level, which is correct for
 * wrong-credentials, lockouts and network failures.
 */
export function splitApiError<K extends string>(
  message: string | null,
  fields: readonly K[],
): { fieldErrors: Partial<Record<K, string>>; formError: string | null } {
  if (!message) return { fieldErrors: {}, formError: null };

  const fieldErrors: Partial<Record<K, string>> = {};
  const leftovers: string[] = [];

  for (const part of message.split(';')) {
    const trimmed = part.trim();
    if (trimmed === '') continue;

    const match = /^([a-zA-Z]+)\s*:\s*(.+)$/.exec(trimmed);
    const key = match?.[1] as K | undefined;

    if (key && fields.includes(key) && match?.[2]) {
      const text = match[2];
      fieldErrors[key] = text.charAt(0).toUpperCase() + text.slice(1);
    } else {
      leftovers.push(trimmed);
    }
  }

  return {
    fieldErrors,
    formError: leftovers.length > 0 ? leftovers.join('. ') : null,
  };
}

/** Good enough to catch a typo, deliberately not RFC 5322. */
export function validateEmailShape(value: string): string | undefined {
  if (value.trim() === '') return 'Enter your email address.';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
    ? undefined
    : 'That does not look like an email address.';
}

export function AuthError({ message }: { message: string | null }): React.JSX.Element | null {
  if (!message) return null;
  return <p role="alert" className="banner bad">{message}</p>;
}

export function AuthNotice({ message }: { message: string | null }): React.JSX.Element | null {
  if (!message) return null;
  return <p role="status" className="banner ok">{message}</p>;
}

export function AuthSubmit({
  children,
  disabled,
  isLoading,
  kind = 'ink',
}: {
  children: ReactNode;
  disabled?: boolean;
  isLoading?: boolean;
  kind?: BtnKind;
}): React.JSX.Element {
  return (
    <Btn type="submit" kind={kind} icon="right" full className="submit"
      disabled={disabled ?? false} aria-busy={isLoading ?? false}>
      {children}
    </Btn>
  );
}
