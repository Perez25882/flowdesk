import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Panel, PanelHead } from '@/components/ui/Panel';
import { appleLink, googleLink, useCalendarLink } from '@/hooks/useCalendarLink';

// Matches Button's secondary/sm look; these are links that leave the app, so they are anchors.
const LINK_BUTTON =
  'inline-flex h-8 items-center justify-center whitespace-nowrap rounded-full bg-surface px-3 text-sm font-medium tracking-tight text-text-primary shadow-[inset_0_0_0_1px_var(--color-border-strong)] hover:bg-surface-hover';

/** Puts bookings and drop-off due dates in the owner's own phone calendar through a private subscription link. */
export default function CalendarLink(): React.JSX.Element {
  const { status, make, stop } = useCalendarLink();
  const [copied, setCopied] = useState(false);
  const url = make.data?.url;
  const active = status.data?.active ?? false;

  async function copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Panel>
      <PanelHead title="Bookings in your phone's calendar" />
      <div className="flex flex-col gap-3 p-4">
        <p className="flex items-start gap-2 text-sm text-text-secondary">
          <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>
            See every booking, and the day each drop-off is due, in the calendar app you already use. It updates by itself, usually within a few hours.
          </span>
        </p>

        {url ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium text-text-primary">Your link is ready. Add it on your phone now: Flowdesk shows it only once.</p>
            <div className="flex flex-wrap items-center gap-2">
              <a className={LINK_BUTTON} href={appleLink(url)}>Add to iPhone calendar</a>
              <a className={LINK_BUTTON} href={googleLink(url)} target="_blank" rel="noreferrer">Add to Google Calendar</a>
              <Button variant="ghost" size="sm" onClick={() => void copy(url)}>{copied ? 'Copied' : 'Copy link'}</Button>
            </div>
            <input
              readOnly
              value={url}
              aria-label="Your private calendar link"
              onFocus={(e) => e.currentTarget.select()}
              className="fd-input fd-input-compact h-10 font-mono text-xs"
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {active && <span className="text-sm font-medium text-text-primary">Your calendar link is on.</span>}
            <Button size="sm" disabled={make.isPending || status.isLoading} onClick={() => { setCopied(false); make.mutate(); }}>
              {active ? 'Make a new link' : 'Make my calendar link'}
            </Button>
          </div>
        )}

        {active && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
            <span>{url ? 'Anyone with this link can see your bookings. Keep it to yourself.' : 'A new link replaces the old one, which stops working.'}</span>
            <Button variant="ghost" size="sm" disabled={stop.isPending} onClick={() => stop.mutate()}>Stop this link</Button>
          </div>
        )}
        <p className="text-xs text-text-muted">Reminders come an hour before a booking and at 8am on a due day. Your calendar app may use its own reminder settings instead.</p>

        {(make.isError || stop.isError || status.isError) && (
          <p role="alert" className="text-sm text-danger">That did not work. Try again.</p>
        )}
      </div>
    </Panel>
  );
}
