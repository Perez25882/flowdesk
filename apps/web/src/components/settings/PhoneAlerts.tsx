import { BellRing } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Panel, PanelHead } from '@/components/ui/Panel';
import { usePhoneAlerts, type PhoneState } from '@/hooks/usePhoneAlerts';

const HELP: Partial<Record<PhoneState, string>> = {
  unsupported: 'This browser cannot show alerts. Open Flowdesk in Chrome on Android, or in Safari on iPhone.',
  'install-first': 'On iPhone, add Flowdesk to your Home Screen first: tap Share, then "Add to Home Screen". Open Flowdesk from the new icon and come back here.',
  blocked: 'Alerts are blocked for Flowdesk in this browser. Allow notifications for this site in the browser settings, then reload.',
};

/** Turns on alerts on the phone or computer the owner is holding, and sends a test so they can see one arrive. */
export default function PhoneAlerts(): React.JSX.Element {
  const { setup, state, busy, error, turnOn, turnOff, test } = usePhoneAlerts();
  const available = setup.data?.push.available ?? false;
  const devices = setup.data?.push.devices ?? 0;
  const tested = test.data;

  return (
    <Panel>
      <PanelHead title="Alerts on your phone" />
      <div className="flex flex-col gap-3 p-4">
        <p className="flex items-start gap-2 text-sm text-text-secondary">
          <BellRing className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>
            Get a buzz when an order or booking comes in, a chat needs you, money arrives or stock runs low. Turn it on once on each phone you use.
          </span>
        </p>

        {setup.isSuccess && !available ? (
          <p className="rounded-md bg-surface-sunken p-3 text-sm text-text-secondary">Phone alerts are not set up on this server yet.</p>
        ) : HELP[state] ? (
          <p className="rounded-md bg-warning-muted p-3 text-sm text-text-secondary">{HELP[state]}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {state === 'on' ? (
              <>
                <span className="text-sm font-medium text-text-primary">On for this phone.</span>
                <Button variant="secondary" size="sm" disabled={busy} onClick={() => void turnOff()}>Turn off here</Button>
              </>
            ) : (
              <Button size="sm" disabled={busy || state === 'checking' || !available} onClick={() => void turnOn()}>
                Turn on alerts on this phone
              </Button>
            )}
          </div>
        )}

        {error && <p role="alert" className="text-sm text-danger">{error}</p>}

        <div className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
          <span>{devices === 0 ? 'No phone gets alerts yet.' : `Alerts reach ${devices} phone${devices === 1 ? '' : 's'} or computer${devices === 1 ? '' : 's'}.`}</span>
          <Button variant="ghost" size="sm" disabled={test.isPending} onClick={() => test.mutate()}>Send a test alert</Button>
        </div>
        {tested && (
          <p className="text-sm text-text-secondary" aria-live="polite">
            {tested.pushed > 0 ? `Sent to ${tested.pushed} phone${tested.pushed === 1 ? '' : 's'}.` : 'No phone took it.'}
            {tested.emailed ? ' Also emailed you.' : ''}
          </p>
        )}
        {test.isError && <p role="alert" className="text-sm text-danger">The test could not be sent. Try again.</p>}
      </div>
    </Panel>
  );
}
