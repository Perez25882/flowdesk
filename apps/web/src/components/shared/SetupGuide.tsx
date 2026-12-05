import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useOnboarding } from '@/hooks/useOnboarding';
import { Btn, BtnLink, Chip } from '@/components/ember/kit';
import { currentStepIndex, nextStepAfter } from '@/lib/setup-steps';

const TOUR = 'flowdesk.setup-tour';

/** Called when the owner leaves the setup page for a step, so the guide follows them. */
export function startSetupTour(): void {
  sessionStorage.setItem(TOUR, '1');
}

/**
 * Keeps business setup going across the ordinary pages its steps live on.
 * Shown while a required step is unfinished, and for the rest of a setup the
 * owner started from the setup page until they finish or put it off.
 */
export default function SetupGuide(): React.JSX.Element | null {
  const { data } = useOnboarding();
  const location = useLocation();
  const navigate = useNavigate();
  const [touring, setTouring] = useState(() => sessionStorage.getItem(TOUR) === '1');
  if (!data || (data.ready && !touring)) return null;

  const at = currentStepIndex(data.steps, location);
  const step = data.steps[at];
  const next = nextStepAfter(data.steps, at);
  const stop = () => { sessionStorage.removeItem(TOUR); setTouring(false); };

  return (
    <section className="setup-guide" aria-label="Business setup">
      <div>
        <span className="mono">SETUP · {data.completed} OF {data.total} DONE</span>
        <b>{step ? step.title : 'Finish setting up your business'}</b>
        {step?.done && <Chip tone="done">Done</Chip>}
      </div>
      <nav>
        <Link to="/setup">All steps</Link>
        {touring && data.ready && <button type="button" onClick={stop}>Finish later</button>}
        {next
          ? <BtnLink to={next.href} kind="ink" sm icon="right">{step ? 'Next' : 'Continue'}: {next.title}</BtnLink>
          : <Btn kind="ink" sm icon="right" onClick={() => { stop(); navigate('/dashboard'); }}>Finish setup</Btn>}
      </nav>
    </section>
  );
}
