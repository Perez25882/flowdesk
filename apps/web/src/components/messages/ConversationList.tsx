import type { ConversationRow } from '@/hooks/useConversations';
import { Avatar, Chip } from '@/components/ember/kit';
import { customerLabel } from '@/lib/utils';

/**
 * The left pane, as the mock: the conversations waiting on someone first, then
 * everyone else under a quiet label. Only a waiting conversation carries colour,
 * because it is the one question anyone opens this page to answer.
 */
export default function ConversationList({ rows, grouped, selectedId, onSelect }: {
  rows: ConversationRow[];
  grouped: boolean;
  selectedId: string | null;
  onSelect: (customerId: string) => void;
}): React.JSX.Element {
  const item = (row: ConversationRow): React.JSX.Element => (
    <li key={row.customerId}><ConversationItem row={row} selected={row.customerId === selectedId} onSelect={onSelect} /></li>
  );
  if (!grouped) return <ul>{rows.map(item)}</ul>;
  const waiting = rows.filter((row) => row.needsYou);
  const rest = rows.filter((row) => !row.needsYou);
  return (
    <>
      <ul>{waiting.map(item)}</ul>
      {waiting.length > 0 && rest.length > 0 && <p className="grp label">No reply needed</p>}
      <ul>{rest.map(item)}</ul>
    </>
  );
}

/** "2m", "14m", "1h", "3d": how long ago, as short as the mock writes it. */
export function ago(iso: string, now: number = Date.now()): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (mins < 60) return `${mins}m`;
  if (mins < 60 * 24) return `${Math.floor(mins / 60)}h`;
  return `${Math.floor(mins / (60 * 24))}d`;
}

function ConversationItem({ row, selected, onSelect }: {
  row: ConversationRow;
  selected: boolean;
  onSelect: (customerId: string) => void;
}): React.JSX.Element {
  const label = customerLabel(row);
  const body = row.preview?.body?.trim() || (row.preview ? 'Sent a photo or file' : '');
  const unread = (row.inbox?.unread ?? 0) > 0 || Boolean(row.inbox?.manuallyUnread);
  return (
    <button type="button" className={`cv${unread ? ' unread' : ''}`} onClick={() => onSelect(row.customerId)} aria-current={selected ? 'true' : undefined}>
      <Avatar name={row.name && /\p{L}/u.test(row.name) ? row.name : '?'} size={40} />
      <span className="cx">
        <span className="cr"><b>{label}</b><span className="mono">{ago(row.lastActivityAt)}</span></span>
        <small>{row.preview?.fromShop && 'You: '}{body}</small>
        {(row.needsYou || row.inbox?.assignee || unread) && (
          <span className="tags">
            {row.needsYou && <Chip tone="sig" dot>{row.waiting === 1 ? 'Waiting on you' : `${row.waiting} waiting on you`}</Chip>}
            {row.inbox?.assignee && <span className="as">{row.inbox.assignee.name}</span>}
            {unread && <span className="as">{row.inbox?.unread ? `${row.inbox.unread} unread` : 'Marked unread'}</span>}
          </span>
        )}
      </span>
    </button>
  );
}
