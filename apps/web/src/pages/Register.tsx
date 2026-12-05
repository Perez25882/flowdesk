import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { MIN_PASSWORD_LENGTH } from '@flowdesk/shared';
import { useRegister, isAuthenticated } from '@/hooks/useAuth';
import { withCountryCode } from '@/lib/phone';
import AuthShell, {
  AuthField,
  AuthSubmit,
  AuthError,
  useFieldErrors,
  splitApiError,
  validateEmailShape,
  type FieldErrors,
} from '@/components/auth/AuthShell';

/** The server's own ceiling, from auth.schema.ts. bcrypt ignores past 72 bytes. */
const MAX_PASSWORD_LENGTH = 72;

type Field = 'businessName' | 'ownerName' | 'email' | 'phone' | 'password';

const FIELDS = ['businessName', 'ownerName', 'email', 'phone', 'password'] as const;
const ORDER: Field[] = ['businessName', 'ownerName', 'email', 'phone', 'password'];

/** Four bars, as in the mock: short, closer, long enough, comfortably long. */
function strength(length: number): number {
  if (length === 0) return 0;
  if (length < MIN_PASSWORD_LENGTH) return length < MIN_PASSWORD_LENGTH / 2 ? 1 : 2;
  return length < MIN_PASSWORD_LENGTH + 4 ? 3 : 4;
}

export default function RegisterPage(): React.JSX.Element {
  const navigate = useNavigate();
  const register = useRegister();

  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // `RefObject<HTMLInputElement>`, not `RefObject<HTMLInputElement | null>`.
  // The second is the React 19 spelling and does not assign to a DOM `ref` prop
  // on React 18's types; it was overriding what `useRef<HTMLInputElement>(null)`
  // already returns. This shape keeps `.current` for the focus call below while
  // still being something the input can accept.
  const refs: Record<Field, React.RefObject<HTMLInputElement>> = {
    businessName: useRef<HTMLInputElement>(null),
    ownerName: useRef<HTMLInputElement>(null),
    email: useRef<HTMLInputElement>(null),
    phone: useRef<HTMLInputElement>(null),
    password: useRef<HTMLInputElement>(null),
  };

  useEffect(() => {
    if (isAuthenticated()) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  const busy = register.isPending;
  const serverMessage = register.error instanceof Error ? register.error.message : null;

  const validate = useMemo(
    () =>
      (field: Field, value: string): string | undefined => {
        const trimmed = value.trim();
        switch (field) {
          case 'businessName':
            return trimmed === '' ? 'What is the business called?' : undefined;
          case 'ownerName':
            return trimmed === '' ? 'Enter your name.' : undefined;
          case 'email':
            return validateEmailShape(value);
          case 'phone':
            // Genuinely optional, so an empty value is never wrong.
            return undefined;
          case 'password':
            if (value.length < MIN_PASSWORD_LENGTH) {
              return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
            }
            if (value.length > MAX_PASSWORD_LENGTH) {
              return `Keep it under ${MAX_PASSWORD_LENGTH} characters.`;
            }
            return undefined;
          default:
            return undefined;
        }
      },
    [],
  );

  const { errors, handleBlur, handleChange, setErrors } = useFieldErrors<Field>(validate);

  // A 409 on this form means the email is taken, which is a fact about the
  // email box and belongs under it rather than in a banner above the form.
  const split = splitApiError<Field>(serverMessage, FIELDS);
  const emailTaken = /already exists|already registered|taken/i.test(serverMessage ?? '');
  const shown: FieldErrors<Field> = {
    ...errors,
    ...split.fieldErrors,
    ...(emailTaken
      ? { email: 'An account with this email already exists. Sign in instead?' }
      : {}),
  };

  /**
   * How far off the minimum the password is, while it is being typed.
   *
   * Shown as a hint, not as an error. Red text under a field someone is
   * halfway through filling reads as a rejection of what they have typed,
   * when it is really just a progress count. It only becomes an error once
   * they leave the field short, which `useFieldErrors` handles.
   */
  const remaining = MIN_PASSWORD_LENGTH - password.length;
  const passwordHint =
    password.length === 0
      ? `${MIN_PASSWORD_LENGTH} characters or more. Nothing else required.`
      : remaining > 0
        ? `${remaining} more to go.`
        : 'Long enough.';

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (busy) return;

    const values: Record<Field, string> = { businessName, ownerName, email, phone, password };
    const next: FieldErrors<Field> = {};
    for (const field of ORDER) {
      next[field] = validate(field, values[field]);
    }

    if (ORDER.some((field) => next[field])) {
      setErrors(next);
      const first = ORDER.find((field) => next[field]);
      if (first) refs[first].current?.focus();
      return;
    }

    register.mutate(
      {
        businessName: businessName.trim(),
        ownerName: ownerName.trim(),
        email: email.trim(),
        password,
        ...(phone.trim() ? { phone: withCountryCode(phone) } : {}),
      },
      {
        // Verify first, skippable. Connecting the WhatsApp number is still the
        // step that makes the product do anything, and the verification page
        // hands straight over to it either way.
        onSuccess: () => navigate('/verify-email', { replace: true }),
      },
    );
  }

  const bars = strength(password.length);

  return (
    <AuthShell
      variant="register"
      eyebrow="14 days free"
      title="Open your desk."
      subtitle="You'll be taking orders in the chat this afternoon. You pick a plan before the trial ends."
      footer={
        <>
          Already have a desk? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="two">
          <AuthField
            id="ownerName"
            label="Your name"
            type="text"
            autoComplete="name"
            value={ownerName}
            onChange={(value) => {
              setOwnerName(value);
              handleChange('ownerName', value);
            }}
            onBlur={() => handleBlur('ownerName', ownerName)}
            inputRef={refs.ownerName}
            error={shown.ownerName}
            placeholder="Ama Serwaa"
            required
          />

          <AuthField
            id="businessName"
            label="Business name"
            type="text"
            autoComplete="organization"
            value={businessName}
            onChange={(value) => {
              setBusinessName(value);
              handleChange('businessName', value);
            }}
            onBlur={() => handleBlur('businessName', businessName)}
            inputRef={refs.businessName}
            error={shown.businessName}
            placeholder="Ama's Closet"
            required
          />
        </div>

        <AuthField
          id="email"
          label="Email"
          type="email"
          icon="mail"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(value) => {
            setEmail(value);
            handleChange('email', value);
          }}
          onBlur={() => handleBlur('email', email)}
          inputRef={refs.email}
          error={shown.email}
          placeholder="you@yourbusiness.com"
          required
        />

        <AuthField
          id="phone"
          label="Phone number"
          type="tel"
          prefix="GH +233"
          inputMode="tel"
          autoComplete="tel-national"
          value={phone}
          onChange={setPhone}
          inputRef={refs.phone}
          error={shown.phone}
          placeholder="24 418 7702"
          labelEnd={<small>Optional, for account recovery</small>}
        />

        <AuthField
          id="password"
          label="Password"
          type="password"
          icon="lock"
          autoComplete="new-password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            handleChange('password', value);
          }}
          onBlur={() => handleBlur('password', password)}
          inputRef={refs.password}
          error={shown.password}
          hint={passwordHint}
          hintGood={remaining <= 0}
          below={
            <div className="str" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => <i key={n} className={n <= bars ? 'on' : undefined} />)}
            </div>
          }
          required
        />

        <p className="terms">
          By creating a shop you agree to the <Link to="/terms">Terms</Link> and{' '}
          <Link to="/privacy">Privacy policy</Link>.
        </p>

        <AuthError message={emailTaken ? null : split.formError} />

        <AuthSubmit kind="sig" disabled={busy} isLoading={busy}>
          {busy ? 'Creating your shop' : 'Create my shop'}
        </AuthSubmit>
      </form>
    </AuthShell>
  );
}
