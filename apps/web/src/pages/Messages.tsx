import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SkeletonRows } from '@/components/ui/Skeleton';
import ConversationList from '@/components/messages/ConversationList';
import ConversationThread from '@/components/messages/ConversationThread';
import CustomerContext from '@/components/messages/CustomerContext';
import {
  useConversations,
  useInboxRealtime,
  useThread,
  type ConversationRow,
  type AssignmentFilter,
  type InboxFilter,
  type Thread,
} from '@/hooks/useConversations';
import { useBadges } from '@/hooks/useBadges';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import CommercePanel from '@/components/shared/CommercePanel';
import { isOwner } from '@/hooks/useAuth';
import { ApiError } from '@/lib/api';
import { Btn, Icon } from '@/components/ember/kit';
import { StateCard } from '@/components/ember/State';
import '@/styles/ember/messages.css';

/**
 * The inbox, as the approved mock: one card with the conversations on the
 * left, the open conversation in the middle and who the customer is on the
 * right.
 *
 * The open conversation lives in the URL (`?c=`), so refreshing keeps it open,
 * the back button returns to the list on a phone, and a conversation can be
 * linked to directly.
 */
export default function MessagesPage(): React.JSX.Element {
  const [params] = useSearchParams();
  if (params.get('view') === 'cases') return (
    <div className="em-page em-orders">
      <div className="em-top"><h1>Customer cases</h1><div className="acts"><Link className="quotes" to="/messages">Back to messages</Link></div></div>
      <CommercePanel section="cases" />
    </div>
  );
  return <Conversations />;
}

function Conversations(): React.JSX.Element {
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<InboxFilter>(() => (params.get('filter') === 'needs_you' ? 'needs_you' : 'all'));
  const [assignment, setAssignment] = useState<AssignmentFilter>('all');
  const [search, setSearch] = useState('');
  const query = useDebouncedValue(search, 250);
  const { data: badges } = useBadges();

  const selectedId = params.get('c');

  useInboxRealtime();
  const list = useConversations(filter, query, assignment);
  const thread = useThread(selectedId);

  const rows = useMemo(
    () => [...new Map(list.data?.pages.flatMap((page) => page.conversations.map((row) => [row.customerId, row] as const)) ?? []).values()],
    [list.data],
  );

  function select(customerId: string | null): void {
    const next = new URLSearchParams(params);
    if (customerId) next.set('c', customerId);
    else next.delete('c');
    setParams(next);
  }

  const tabs: { value: InboxFilter; label: string; count?: number | undefined; hot?: boolean }[] = [
    { value: 'all', label: 'All' },
    { value: 'needs_you', label: 'Needs you', count: badges?.reviewMessages, hot: true },
    { value: 'unread', label: 'Unread', count: badges?.unreadConversations },
  ];

  return (
    <div className={`em-page em-msgs${selectedId ? ' open' : ''}`}>
      <section className="ib" aria-label="Conversations">
        <div className="ib-h">
          <div className="hrow"><h1>Messages</h1><Link className="lnk" to="/messages?view=cases">Customer cases</Link></div>
          <div className="em-seg" role="tablist" aria-label="Filter conversations">
            {tabs.map((tab) => (
              <button key={tab.value} type="button" role="tab" aria-selected={filter === tab.value} onClick={() => setFilter(tab.value)}>
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && <em className={tab.hot ? 'hot' : undefined}>{tab.count}</em>}
              </button>
            ))}
          </div>
          <label className="em-search">
            <Icon name="search" size={17} />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customers" aria-label="Search conversations" />
          </label>
          <label className="asg">
            Showing
            <select aria-label="Filter by assignment" value={assignment} onChange={(event) => setAssignment(event.target.value as AssignmentFilter)}>
              <option value="all">all conversations</option>
              <option value="assigned">assigned</option>
              <option value="unassigned">unassigned</option>
              {!isOwner() && <option value="mine">assigned to me</option>}
            </select>
          </label>
        </div>

        <div className="list">
          <ListBody filter={filter} assignment={assignment} query={query} isLoading={list.isLoading} error={list.error}
            onRetry={() => void list.refetch()} rows={rows} selectedId={selectedId} onSelect={select} onShowAll={() => setFilter('all')} />
          {list.hasNextPage && (
            <button type="button" className="more" onClick={() => void list.fetchNextPage()} disabled={list.isFetchingNextPage}>
              {list.isFetchingNextPage ? 'Loading…' : 'Show older conversations'}
            </button>
          )}
        </div>
      </section>

      <section className="th" aria-label="Conversation">
        <ThreadBody selectedId={selectedId} isLoading={thread.isLoading} error={thread.error}
          onRetry={() => void thread.refetch()} data={thread.data} onBack={() => select(null)} />
      </section>

      {selectedId && <CustomerContext customerId={selectedId} />}
      {!selectedId && <aside className="cx2" aria-hidden="true" />}
    </div>
  );
}

function ListBody({ filter, assignment, query, isLoading, error, onRetry, rows, selectedId, onSelect, onShowAll }: {
  filter: InboxFilter;
  assignment: AssignmentFilter;
  query: string;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  rows: ConversationRow[];
  selectedId: string | null;
  onSelect: (customerId: string) => void;
  onShowAll: () => void;
}): React.JSX.Element {
  if (isLoading) return <SkeletonRows count={6} className="p-4" />;
  if (error) return <p className="msg" role="alert">Conversations didn&apos;t load.<button type="button" onClick={onRetry}>Try again</button></p>;
  if (rows.length > 0) return <ConversationList rows={rows} grouped={filter === 'all'} selectedId={selectedId} onSelect={onSelect} />;
  if (query.trim()) return <p className="msg">No one matches &ldquo;{query}&rdquo;.</p>;
  if (assignment !== 'all' || filter === 'unread') return <p className="msg">No conversations match these filters.</p>;
  return filter === 'needs_you'
    ? <StateCard art="chat" title="Nothing needs you" actions={<Btn kind="line" sm icon="right" onClick={onShowAll}>See all messages</Btn>}>
        The assistant is handling every chat. Anything it can&apos;t answer will show up here first.
      </StateCard>
    : <p className="msg"><b>No conversations yet</b>They show up here as soon as a customer messages your WhatsApp number.</p>;
}

function ThreadBody({ selectedId, isLoading, error, onRetry, data, onBack }: {
  selectedId: string | null;
  isLoading: boolean;
  error: Error | null;
  onRetry: () => void;
  data: Thread | undefined;
  onBack: () => void;
}): React.JSX.Element {
  if (!selectedId) return <p className="empty-th">Choose a conversation to read it.</p>;
  if (isLoading) return <SkeletonRows count={5} className="p-4" />;
  if (error instanceof ApiError && error.status === 403) {
    return <p role="alert" className="empty-th">Your current role cannot open this conversation.</p>;
  }
  if (error || !data) return <p className="empty-th" role="alert">This conversation didn&apos;t load.<button type="button" className="ml-2 underline" onClick={onRetry}>Try again</button></p>;
  return <ConversationThread key={data.customer.id} thread={data} onBack={onBack} />;
}
