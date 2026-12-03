import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import type { Thread, ThreadMessage } from '@/hooks/useConversations';
import { useSendReply, useDismissDraft } from '@/hooks/useMessages';
import { apiFetch, apiFetchBlob } from '@/lib/api';
import { Avatar, Btn, BtnLink, Icon } from '@/components/ember/kit';
import InboxControls from './InboxControls';
import { can, getUserRole } from '@/hooks/useAuth';
import { getNavItem, mayOpenNavigation } from '@/config/navigation';
import { customerLabel, formatPhone } from '@/lib/utils';

/**
 * One customer's conversation, read top to bottom.
 *
 * The question this pane exists to answer is the one an owner has after
 * handing their WhatsApp to an assistant: what was said to this customer on my
 * behalf, and does anything still need me? So the shop's side is set apart
 * from the customer's by position and colour, the messages still waiting are
 * marked where they sit, and who sent a reply is stated only where it is
 * actually recorded — a guess would put a person's words in the machine's
 * mouth or the reverse.
 */
export default function ConversationThread({
  thread,
  onBack,
}: {
  thread: Thread;
  onBack: () => void;
}): React.JSX.Element {
  const endRef = useRef<HTMLDivElement>(null);
  const [older, setOlder] = useState<Thread[]>([]);
  const next = older.length ? older[0]?.nextBefore : thread.nextBefore;
  const history = useMutation({
    mutationFn: (before: string) => apiFetch<Thread>(`/conversations/${encodeURIComponent(thread.customer.id)}?before=${encodeURIComponent(before)}`),
    onSuccess: (page) => setOlder((previous) => [page, ...previous]),
  });
  const days = useMemo(() => groupByDay([...new Map([...older.flatMap((page) => page.messages), ...thread.messages]
    .map((message) => [message.id, message])).values()]), [older, thread.messages]);

  // Open at the newest message, the way every messaging app does. Without this
  // a long thread opens on messages from weeks ago.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [thread.customer.id]);

  const label = customerLabel(thread.customer);
  const phone = formatPhone(thread.customer.waNumber);
  const waiting = thread.messages.filter((message) => message.needsYou && !message.fromShop).length;

  return (
    <>
      <header className="th-h">
        <button type="button" className="back" onClick={onBack} aria-label="Back to conversations"><Icon name="left" size={18} /></button>
        <Avatar name={thread.customer.name ?? '?'} size={40} />
        <div>
          <b>{label}</b>
          <small>WhatsApp{label !== phone && <> · <span className="mono">{phone}</span></>}</small>
        </div>
        <div className="acts">
          {can('orders.create') && <BtnLink to="/orders?new=1" kind="line" sm icon="plus">Order</BtnLink>}
          {mayOpen('/customers') && <BtnLink to={`/customers/${thread.customer.id}`} kind="ink" sm icon="users">Profile</BtnLink>}
        </div>
      </header>
      {thread.inbox && <InboxControls customerId={thread.customer.id} inbox={thread.inbox} />}
      {waiting > 0 && (
        <div className="hand">
          <span className="i"><Icon name="bell" size={18} /></span>
          <div>
            <b>This chat is waiting on you</b>
            <small>{waiting === 1 ? 'One message' : `${waiting} messages`} from {label} {waiting === 1 ? 'has' : 'have'} not been answered yet.</small>
          </div>
        </div>
      )}

      <div className="feed">
        {next && <button type="button" className="older" disabled={history.isPending}
          onClick={() => history.mutate(next)}>{history.isPending ? 'Loading history…' : 'Load earlier messages'}</button>}
        {history.isError && <p role="alert" className="sys">Earlier messages could not load. Try again.</p>}
        {days.map((day) => (
          <section key={day.key} aria-label={day.label} className="contents">
            <span className="day mono">{day.label}</span>
            {day.messages.map((message) => <Bubble key={message.id} message={message} />)}
          </section>
        ))}
        <div ref={endRef} />
      </div>

      <Composer thread={thread} />
    </>
  );
}

function mayOpen(path: string): boolean {
  const item = getNavItem(path);
  return item ? mayOpenNavigation(item, getUserRole()) : false;
}

const deliveryLabels: Record<string, string> = {
  AUTHORIZED: 'Accepted by Flowdesk',
  QUEUED: 'Queued',
  SENDING: 'Sending',
  PROVIDER_ACCEPTED: 'Accepted by WhatsApp',
  DELIVERED: 'Delivered',
  READ: 'Read',
  FAILED: 'Delivery failed',
  RETRY_PENDING: 'Waiting to retry',
  REVIEW_REQUIRED: 'Delivery needs review',
};

function Attachment({ id }: { id: string }): React.JSX.Element {
  const download = useMutation({ mutationFn: () => apiFetchBlob('/messages/' + encodeURIComponent(id) + '/media'),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf',
        'audio/ogg': 'ogg', 'video/mp4': 'mp4', 'text/plain': 'txt' }[blob.type] ?? 'bin';
      link.download = 'message-attachment.' + extension;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } });
  return <><button type="button" className="att" disabled={download.isPending} onClick={() => download.mutate()}>
    {download.isPending ? 'Downloading…' : 'Download attachment'}</button>
    {download.isError && <p role="alert" className="att">This attachment could not be downloaded.</p>}</>;
}

function Bubble({ message }: { message: ThreadMessage }): React.JSX.Element {
  const body = message.body?.trim() || (message.type === 'IMAGE' ? 'Photo' : 'Attachment');
  // Who sent a reply is said only where it is recorded; a guess would put a person's words in the machine's mouth.
  const attribution = message.sentBy === 'phone' ? 'From your phone' : message.sentBy === 'staff' ? 'By staff' : null;
  const cls = ['b', message.fromShop && 'me', message.needsYou && 'need'].filter(Boolean).join(' ');
  return (
    <div className={cls}>
      {attribution && <div className="who">{attribution}</div>}
      {body}
      {message.hasAttachment && <div><Attachment id={message.id} /></div>}
      <time dateTime={message.createdAt}>
        {formatTime(message.createdAt)}
        {message.deliveryState && ` · ${deliveryLabels[message.deliveryState] ?? message.deliveryState}`}
        {message.needsYou && ' · Needs a reply'}
      </time>
    </div>
  );
}

/** WhatsApp allows a free-form reply only within 24 hours of the customer's last message. */
const REPLY_WINDOW_MS = 24 * 60 * 60 * 1000;

function Composer({ thread }: { thread: Thread }): React.JSX.Element {
  const [body, setBody] = useState('');
  const send = useSendReply();
  const dismiss = useDismissDraft();

  // A reply attaches to the customer's most recent message. With none there is
  // nothing to reply to — WhatsApp will not let a shop open a conversation with
  // free text, only answer one.
  const lastInbound = [...thread.messages].reverse().find((m) => !m.fromShop) ?? null;
  const windowClosed =
    lastInbound !== null &&
    Date.now() - new Date(lastInbound.createdAt).getTime() > REPLY_WINDOW_MS;

  // Leave typed text intact while the conversation refreshes.
  const draft = lastInbound?.draft ?? '';
  const { reset } = send;
  useEffect(() => {
    setBody('');
    reset();
  }, [thread.customer.id, reset]);

  if (!lastInbound) {
    return <p className="note-line">This customer hasn&apos;t messaged you, so there&apos;s nothing to reply to yet.</p>;
  }

  const target = lastInbound;

  function submit(): void {
    const text = body.trim();
    if (!text || send.isPending || windowClosed) return;
    send.mutate({ id: target.id, body: text, source: text === draft ? 'assistant_draft' : draft ? 'human_takeover' : 'human' },
      { onSuccess: () => setBody('') });
  }

  return (
    <>
      {draft && (
        <div className="draft">
          <span className="label"><Icon name="spark" size={13} />Assistant draft, waiting for you</span>
          <p>{draft}</p>
          <div className="row">
            <Btn kind="ink" sm icon="check" disabled={send.isPending || dismiss.isPending || windowClosed}
              onClick={() => send.mutate({ id: target.id, body: draft, source: 'assistant_draft' })}>Approve and send</Btn>
            <Btn kind="line" sm icon={null} onClick={() => setBody(draft)}>Edit it</Btn>
            <Btn kind="line" sm icon={null} disabled={send.isPending || dismiss.isPending}
              onClick={() => dismiss.mutate({ id: target.id })}>Discard</Btn>
          </div>
        </div>
      )}
      {(send.error || dismiss.error) && <p role="alert" className="alert">{send.error?.message ?? dismiss.error?.message}</p>}
      {send.isSuccess && <p role="status" className="ok">Reply accepted for sending.</p>}
      <form className="comp" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <label htmlFor="reply" className="sr-only">Reply to {customerLabel(thread.customer)}</label>
        <textarea id="reply" value={body} rows={1} placeholder="Write a reply"
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends and Shift+Enter breaks the line, as in every messaging app.
            if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(); }
          }} />
        <div className="row">
          {windowClosed
            ? <small>Their last message was over a day ago. WhatsApp only allows approved templates now, so a typed reply won&apos;t be delivered.</small>
            : <small>Enter to send · Shift+Enter for a new line</small>}
          <Btn type="submit" kind="sig" sm icon="send" disabled={!body.trim() || send.isPending || windowClosed}>
            {send.isPending ? 'Sending…' : draft ? 'Send instead' : 'Send'}
          </Btn>
        </div>
      </form>
    </>
  );
}

interface Day {
  key: string;
  label: string;
  messages: ThreadMessage[];
}

/**
 * Splits the thread at each calendar day.
 *
 * A conversation spanning days reads as one undifferentiated column without
 * these, and "yesterday at 4pm" versus "this morning" is often the whole story
 * of why an order is late.
 */
function groupByDay(messages: ThreadMessage[]): Day[] {
  const days: Day[] = [];
  for (const message of messages) {
    const date = new Date(message.createdAt);
    const key = date.toDateString();
    const current = days[days.length - 1];
    if (current && current.key === key) {
      current.messages.push(message);
    } else {
      days.push({ key, label: dayLabel(date), messages: [message] });
    }
  }
  return days;
}

function dayLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}),
  });
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
}
