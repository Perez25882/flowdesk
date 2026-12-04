import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import { useOnboarding, providerLabels, type OnboardingState, type SetupProfile } from '@/hooks/useOnboarding';
import { Btn, Chip, EmLogo, Icon, type IconName } from '@/components/ember/kit';
import { startSetupTour } from '@/components/shared/SetupGuide';
import { nextStepAfter } from '@/lib/setup-steps';
import '@/styles/ember/setup.css';

const PROFILES: { value: SetupProfile; icon: IconName; label: string; description: string; gets: string }[] = [
  { value: 'ONLINE_RETAIL', icon: 'box', label: 'Retail and online sales', description: 'Sell items from a catalogue and fulfil orders.', gets: 'Orders, products, delivery zones' },
  { value: 'CUSTOM_ORDER', icon: 'sliders', label: 'Custom orders', description: 'Quote made-to-order work before confirming orders.', gets: 'Quotes, orders, deposits' },
  { value: 'APPOINTMENT', icon: 'calendar', label: 'Appointments and repairs', description: 'Schedule visits, assign staff and take deposits.', gets: 'Bookings, staff, deposits' },
  { value: 'PROFESSIONAL_SERVICES', icon: 'users', label: 'Consultations and professional services', description: 'Qualify inquiries and reserve appointments.', gets: 'Enquiries, bookings' },
];

/** Where Continue goes: the first step still to do. The setup guide then follows the owner there. */
function nextHref(state: OnboardingState): string {
  startSetupTour();
  return nextStepAfter(state.steps, -1)?.href ?? '/dashboard';
}

/**
 * Business setup, as the approved mock: a full-page step with the six steps in
 * a rail on the left and the choice that shapes the workspace on the right.
 * Progress is the server's, derived from what is actually configured.
 */
export default function SetupPage(): React.JSX.Element {
  const setup = useOnboarding();
  const state = setup.data;
  // This page is the profile step; the bar shows how much of the whole setup is done.
  const current = state ? state.steps.findIndex((step) => step.id === 'profile') + 1 || 1 : 0;

  return (
    <div className="em-page em-setup">
      <header className="bar">
        <Link to="/dashboard" aria-label="Flowdesk overview"><EmLogo /></Link>
        {state && (
          <div className="prog" aria-label={`${state.completed} of ${state.total} steps complete`}>
            <span className="mono">STEP {current} OF {state.total}</span>
            <span className="tr"><i style={{ width: `${(state.completed / Math.max(1, state.total)) * 100}%` }} /></span>
          </div>
        )}
        <Link to="/dashboard" className="later">Save and finish later</Link>
      </header>

      {setup.isPending && <p className="wait" role="status">Loading business setup…</p>}
      {setup.isError && (
        <div className="wait" role="alert">
          <p>Business setup could not load.</p>
          <Btn kind="ink" sm icon={null} className="mt-3" onClick={() => void setup.refetch()}>Try again</Btn>
        </div>
      )}

      {state && (
        <div className="lay">
          <nav className="rail" aria-label="Setup steps">
            <ol>
              {state.steps.map((step, index) => {
                const provider = step.id === 'whatsapp' ? state.providers.whatsapp : step.id === 'payouts' ? state.providers.payments : null;
                const cls = step.id === 'profile' ? 'now' : step.done ? 'done' : '';
                return (
                  <li key={step.id}>
                    <Link to={step.id === 'profile' ? '/setup' : step.href} onClick={step.id === 'profile' ? undefined : startSetupTour} className={cls} aria-current={step.id === 'profile' ? 'step' : undefined}>
                      <span className="dot mono">{step.done && step.id !== 'profile' ? <Icon name="check" size={14} sw={2.2} /> : index + 1}</span>
                      <span>
                        <b>{step.title}</b>
                        <small>{provider && !step.done && provider !== 'NOT_CONFIGURED' ? providerLabels[provider] : step.why}</small>
                      </span>
                      {!step.done && !step.blocking && <Chip tone="proc">Optional</Chip>}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </nav>
          <ProfileForm key={state.profileRevision} state={state} />
        </div>
      )}
    </div>
  );
}

function ProfileForm({ state }: { state: OnboardingState }): React.JSX.Element {
  const [profile, select] = useState<SetupProfile | null>(state.profile);
  const client = useQueryClient();
  const navigate = useNavigate();
  const save = useMutation({
    mutationFn: (chosen: SetupProfile) => apiFetch<OnboardingState>('/onboarding/profile', {
      method: 'PUT', body: { profile: chosen, revision: state.profileRevision },
    }),
    onSuccess: (next) => {
      client.setQueryData(['onboarding'], next);
      void client.invalidateQueries({ queryKey: ['business'] });
      void client.invalidateQueries({ queryKey: ['workflow-settings'] });
      navigate(nextHref(next));
    },
  });

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (!profile || save.isPending) return;
      // Nothing changed: carry on without writing a new revision.
      if (profile === state.profile) navigate(nextHref(state));
      else save.mutate(profile);
    }}>
      <h1>How does your<br />business work?</h1>
      <p className="lede">Pick the closest. It decides which workspaces you see and what the assistant asks your customers. You can add more later.</p>
      <fieldset>
        <legend className="sr-only">How does your business work?</legend>
        <div className="opts">
          {PROFILES.map((item) => (
            <label key={item.value} className={`op${profile === item.value ? ' on' : ''}`}>
              <input type="radio" name="profile" value={item.value} required checked={profile === item.value} onChange={() => select(item.value)} />
              <span className="tick" aria-hidden="true">{profile === item.value && <Icon name="check" size={14} sw={2.2} />}</span>
              <span className="ico"><Icon name={item.icon} size={22} /></span>
              <b className="h4">{item.label}</b>
              <span className="desc">{item.description}</span>
              <span className="gets">You get <b>{item.gets}</b></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="acts">
        <small>You can change this in Settings.</small>
        <Btn type="submit" kind="ink" icon="right" disabled={!profile || save.isPending}>{save.isPending ? 'Saving…' : 'Continue'}</Btn>
      </div>
      {save.isError && <p role="alert" className="st bad">{save.error.message}</p>}
    </form>
  );
}
