import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { apiFetch } from '@/lib/api';
import { useOnboarding, providerLabels, type OnboardingState, type SetupProfile } from '@/hooks/useOnboarding';
import { Btn, Chip, EmLogo, Icon, type IconName } from '@/components/ember/kit';
import { startSetupTour } from '@/components/shared/SetupGuide';
import { nextStepAfter } from '@/lib/setup-steps';
import { useBusiness } from '@/hooks/useBusiness';
import { OFFERINGS, OFFERING_LABELS, profileForOfferings, resolveOfferings, type Offering } from '@flowdesk/shared';
import DescribeBusiness from '@/components/setup/DescribeBusiness';
import { applyBody, type DraftPicks } from '@/lib/setup-draft';
import '@/styles/ember/setup.css';

const PROFILES: { value: SetupProfile; icon: IconName; label: string; description: string; gets: string }[] = [
  { value: 'ONLINE_RETAIL', icon: 'box', label: 'Retail and online sales', description: 'Sell items from a catalogue and fulfil orders.', gets: 'Orders, products, delivery zones' },
  { value: 'CUSTOM_ORDER', icon: 'sliders', label: 'Custom orders', description: 'Quote made-to-order work before confirming orders.', gets: 'Quotes, orders, deposits' },
  { value: 'APPOINTMENT', icon: 'calendar', label: 'Appointments and repairs', description: 'Schedule visits, assign staff and take deposits.', gets: 'Bookings, staff, deposits' },
  { value: 'PROFESSIONAL_SERVICES', icon: 'users', label: 'Consultations and professional services', description: 'Qualify inquiries and reserve appointments.', gets: 'Enquiries, bookings' },
];

const OFFERING_ICONS: Record<Offering, IconName> = { SELL: 'box', APPOINTMENTS: 'calendar', DROP_OFF: 'receipt', QUOTES: 'sliders' };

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
  const business = useBusiness();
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
          {(business.data || business.isError) && <ProfileForm key={state.profileRevision} state={state} stored={business.data?.offerings ?? []}
            current={resolveOfferings({ offerings: business.data?.offerings, profile: state.profile, bookingsEnabled: business.data?.bookingsEnabled, serviceEnabled: business.data?.serviceSettings?.enabled })} />}
        </div>
      )}
    </div>
  );
}

function ProfileForm({ state, stored, current }: { state: OnboardingState; stored: string[]; current: Offering[] }): React.JSX.Element {
  // A business that already chose a profile starts from what it has; a new one starts blank.
  const [blocks, setBlocks] = useState<Offering[]>(state.profile || stored.length > 0 ? current : []);
  const [profile, select] = useState<SetupProfile | null>(state.profile);
  const [picks, setPicks] = useState<DraftPicks | null>(null);
  const draft = picks ? applyBody(picks) : null;
  const draftItems = draft ? draft.body.services.length + draft.body.jobTypes.length : 0;
  const draftBlocked = (draft?.problems.length ?? 0) > 0;
  const client = useQueryClient();
  const navigate = useNavigate();
  const blocksChanged = blocks.join() !== stored.join();
  const toggle = (block: Offering) => {
    const next = OFFERINGS.filter((o) => (o === block ? !blocks.includes(o) : blocks.includes(o)));
    setBlocks(next);
    if (next.length > 0) select(profileForOfferings(next));
  };
  const save = useMutation({
    mutationFn: async (chosen: SetupProfile) => {
      let next = state;
      if (blocksChanged) next = await apiFetch<OnboardingState>('/onboarding/offerings', { method: 'PUT', body: { offerings: blocks } });
      if (chosen !== state.profile) next = await apiFetch<OnboardingState>('/onboarding/profile', {
        method: 'PUT', body: { profile: chosen, revision: state.profileRevision },
      });
      if (draft && draftItems > 0) {
        next = (await apiFetch<{ onboarding: OnboardingState }>('/onboarding/draft/apply', { method: 'POST', body: draft.body })).onboarding;
      }
      return next;
    },
    onSuccess: (next) => {
      client.setQueryData(['onboarding'], next);
      void client.invalidateQueries({ queryKey: ['services'] });
      void client.invalidateQueries({ queryKey: ['job-types'] });
      void client.invalidateQueries({ queryKey: ['business'] });
      void client.invalidateQueries({ queryKey: ['workflow-settings'] });
      navigate(nextHref(next));
    },
  });

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (!profile || blocks.length === 0 || draftBlocked || save.isPending) return;
      // Nothing changed: carry on without writing a new revision.
      if (profile === state.profile && !blocksChanged && draftItems === 0) navigate(nextHref(state));
      else save.mutate(profile);
    }}>
      <h1>What does your<br />business do?</h1>
      <p className="lede">Tell us in your own words and Flowdesk drafts your setup for you to check. Or pick what you offer below.</p>
      <DescribeBusiness picks={picks} onPicks={setPicks} onDraft={(result) => {
        if (result.offerings.length === 0) return;
        setBlocks(result.offerings);
        select(profileForOfferings(result.offerings));
      }} />
      <h2 className="sub">What do you offer?</h2>
      <p className="lede">Pick everything you offer. A makeup artist who also sells wigs picks both. It decides which workspaces you see, and you can add more later.</p>
      <fieldset>
        <legend className="sr-only">What do you offer? Pick all that apply</legend>
        <div className="opts">
          {OFFERINGS.map((block) => {
            const on = blocks.includes(block);
            return (
              <label key={block} className={`op${on ? ' on' : ''}`}>
                <input type="checkbox" name="offerings" value={block} checked={on} onChange={() => toggle(block)} />
                <span className="tick" aria-hidden="true">{on && <Icon name="check" size={14} sw={2.2} />}</span>
                <span className="ico"><Icon name={OFFERING_ICONS[block]} size={22} /></span>
                <b className="h4">{OFFERING_LABELS[block].label}</b>
                <span className="desc">{OFFERING_LABELS[block].examples}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <h2 className="sub">How should new chats be handled?</h2>
      <p className="lede">We picked the closest from your answers above. It sets what the assistant asks a new customer first.</p>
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
        <Btn type="submit" kind="ink" icon="right" disabled={!profile || blocks.length === 0 || draftBlocked || save.isPending}>{save.isPending ? 'Saving…' : 'Continue'}</Btn>
      </div>
      {draftBlocked && <p role="status" className="st bad">Before you continue: {draft!.problems.join('; ')}.</p>}
      {save.isError && <p role="alert" className="st bad">{save.error.message}</p>}
    </form>
  );
}
