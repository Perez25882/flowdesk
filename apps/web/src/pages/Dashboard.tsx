import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useBusiness } from '@/hooks/useBusiness';
import { can, canAccessRevenue, getUserRole, isOwner } from '@/hooks/useAuth';
import { useTabParam } from '@/hooks/useTabParam';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { useOrderList, useOrderStats, type OrderListFilter } from '@/hooks/useOrders';
import { useReport } from '@/hooks/useReports';
import { useConversations } from '@/hooks/useConversations';
import { useAppointments } from '@/hooks/useBookings';
import { getNavItem, mayOpenNavigation, workspaceFeatures } from '@/config/navigation';
import { customerLabel } from '@/lib/utils';
import { itemsLine, paymentChip } from '@/lib/order-display';
import { Avatar, Bars, BtnLink, Chip, Icon, LineChart, OrderChip } from '@/components/ember/kit';
import PhoneHome from '@/components/dashboard/PhoneHome';
import WhatsAppFreeMeter from '@/components/dashboard/WhatsAppFreeMeter';
import DropOffsDue from '@/components/dashboard/DropOffsDue';
import { useIsDesktop } from '@/hooks/useMediaQuery';
import '@/styles/ember/dashboard.css';

const WorkCenter = lazy(() => import('@/components/shared/WorkCenter'));
const DailyInsight = lazy(() => import('@/components/shared/DailyInsight'));
const ownerViews = ['overview', 'work', 'insights'] as const;
const staffViews = ['overview'] as const;
const VIEW_LABELS = { overview: 'Overview', work: 'Work center', insights: 'Daily insights' } as const;

/** Shape of `/dashboard/overview`. Reports reads it too. */
export interface WorkspaceOverview {
  orders: { received: number; pending: number; preparing: number; dispatched: number; fulfilled: number };
  visits: { upcoming: number; held: number; completed: number; missed: number; blocked: number } | null;
  care: { open: number } | null;
  money: { verifiedReceipts: string; outstandingInvoices: string; openInvoices: number } | null;
  decisions: { approvals: number; exceptions: number; completed: number } | null;
}

const ORDER_TABS: [OrderListFilter, string][] = [
  ['ALL', 'All'], ['PENDING', 'Pending'], ['PROCESSING', 'Processing'], ['DISPATCHED', 'Out for delivery'],
];
const PENDING = '#F4B455';
const DONE = '#3FA66A';

const hhmm = (iso: string): string => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const sameDay = (a: Date, b: Date): boolean => a.toDateString() === b.toDateString();
const cedis = (n: number): string => n.toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** "GHS 4,820.00" set the way the mock sets it: small GHS, big cedis, grey pesewas. */
function Money({ amount }: { amount: number }): React.JSX.Element {
  const [whole, pesewas] = cedis(amount).split('.');
  return <div className="big num"><sup>GHS</sup>{whole}<span>.{pesewas}</span></div>;
}

function Retry({ what, onRetry }: { what: string; onRetry: () => void }): React.JSX.Element {
  return <p className="quiet" role="alert">{what} could not load. <button type="button" style={{ textDecoration: 'underline' }} onClick={onRetry}>Try again</button></p>;
}

/** Takings are payments in, per day: today against the same day last week. */
function Takings(): React.JSX.Element {
  const report = useReport(30);
  const series = report.data?.series ?? [];
  const today = series[series.length - 1];
  const lastWeek = series[series.length - 8];
  let chip: React.JSX.Element | null = null;
  if (today && lastWeek && lastWeek.revenue > 0) {
    const change = Math.round(((today.revenue - lastWeek.revenue) / lastWeek.revenue) * 100);
    const day = new Date(lastWeek.date).toLocaleDateString('en-GB', { weekday: 'long' });
    chip = <Chip tone={change >= 0 ? 'done' : 'pend'}>{`${change >= 0 ? '+' : '−'}${Math.abs(change)}% on last ${day}`}</Chip>;
  }
  return (
    <section className="k k1" aria-label="Takings today">
      <div className="hd">Takings today {chip}</div>
      {report.isError ? <Retry what="Takings" onRetry={() => void report.refetch()} /> : <Money amount={today?.revenue ?? 0} />}
      <div className="chart">
        <LineChart values={series.slice(-14).map((d) => d.revenue)} width={532} height={96} id="dash-takings" />
      </div>
    </section>
  );
}

function OrdersToday({ wide }: { wide: boolean }): React.JSX.Element {
  const stats = useOrderStats('today');
  const by = stats.data?.byStatus ?? {};
  const parts: [string, OrderListFilter, number, string][] = [
    ['Pending', 'PENDING', by.PENDING ?? 0, PENDING],
    ['Processing', 'PROCESSING', (by.CONFIRMED ?? 0) + (by.PROCESSING ?? 0) + (by.DISPATCHED ?? 0), 'var(--ink)'],
    ['Fulfilled', 'FULFILLED', by.FULFILLED ?? 0, DONE],
  ];
  const any = parts.some(([, , n]) => n > 0);
  return (
    <section className={wide ? 'k k2 wide' : 'k k2'} aria-label="Orders today">
      <div className="hd">Orders today</div>
      {stats.isError ? <Retry what="Orders" onRetry={() => void stats.refetch()} /> : <div className="big num">{stats.data?.totalOrders ?? '—'}</div>}
      <div className="segbar" aria-hidden="true">
        {any ? parts.filter(([, , n]) => n > 0).map(([label, , n, color]) => <i key={label} style={{ flex: n, background: color }} />) : <i className="none" />}
      </div>
      <div className="legend">
        {parts.map(([label, status, n, color]) => (
          <Link key={label} to={`/orders?status=${status}`} style={{ color: 'inherit', textDecoration: 'none' }}>
            <i style={{ background: color }} />{label}<b className="num">{n}</b>
          </Link>
        ))}
      </div>
    </section>
  );
}

function NeedsYou(): React.JSX.Element {
  const list = useConversations('needs_you', '', 'all');
  const first = list.data?.pages[0];
  const rows = first?.conversations ?? [];
  const idle = !list.isPending && rows.length === 0;
  return (
    <section className="k k3" aria-label="Chats that need you">
      <span className="ring" /><span className="ring b" />
      <div className="hd"><Icon name="spark" size={16} /> Needs you</div>
      <div className="big num">{list.isPending ? '—' : `${rows.length}${first?.nextCursor ? '+' : ''}`}</div>
      <p>{idle ? 'Nothing waiting. The assistant is handling every chat.' : 'The assistant stopped and handed these chats to you.'}</p>
      <div className="avstack">{rows.slice(0, 3).map((row) => <Avatar key={row.customerId} name={customerLabel(row)} size={30} />)}</div>
      <BtnLink to="/messages?filter=needs_you" kind="white" icon="right" sm>Open inbox</BtnLink>
    </section>
  );
}

function RecentOrders({ full }: { full: boolean }): React.JSX.Element {
  const navigate = useNavigate();
  const [tab, setTab] = useState<OrderListFilter>('ALL');
  const list = useOrderList({ status: tab, search: '', page: 1 });
  const rows = (list.data?.data ?? []).slice(0, 6);
  const now = new Date();
  return (
    <section className={full ? 'panel full' : 'panel'} aria-labelledby="recent-orders"><div className="core">
      <div className="ph">
        <h2 id="recent-orders">Recent orders</h2>
        <div className="tabs" role="tablist" aria-label="Filter recent orders">
          {ORDER_TABS.map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}>{label}</button>
          ))}
        </div>
        <Link className="more" to={tab === 'ALL' ? '/orders' : `/orders?status=${tab}`}>View all <Icon name="right" size={15} /></Link>
      </div>
      {list.isError ? (
        <div className="empty"><Retry what="Orders" onRetry={() => void list.refetch()} /></div>
      ) : !list.isPending && rows.length === 0 ? (
        <div className="empty">{tab === 'ALL' ? 'No orders yet. They appear here the moment a customer orders in the chat.' : 'Nothing in this state right now.'}</div>
      ) : (
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Status</th><th className="r">Total</th><th className="r">Time</th></tr></thead>
          <tbody>
            {rows.map((order) => {
              const name = customerLabel(order.customer);
              const pay = paymentChip(order);
              const at = new Date(order.createdAt);
              return (
                <tr key={order.id} onClick={() => navigate(`/orders?order=${order.id}`)}>
                  <td><Link className="mono oid" to={`/orders?order=${order.id}`} onClick={(e) => e.stopPropagation()}>#{order.referenceNumber}</Link></td>
                  <td><div className="who"><Avatar name={name} size={28} /><div><b>{name}</b><small>{itemsLine(order.items)}</small></div></div></td>
                  <td><Chip tone={pay.tone}>{pay.label}</Chip></td>
                  <td><OrderChip status={order.status} /></td>
                  <td className="r num"><b>GHS {cedis(Number(order.totalAmount ?? 0))}</b></td>
                  <td className="r mono t">{sameDay(at, now) ? hhmm(order.createdAt) : at.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div></section>
  );
}

function BookingsToday(): React.JSX.Element {
  const [range] = useState(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    return [start.toISOString(), end.toISOString()] as const;
  });
  const appts = useAppointments(range[0], range[1]);
  const rows = (appts.data ?? []).filter((a) => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW')
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const nowIso = new Date().toISOString();
  const current = rows.find((a) => a.endsAt > nowIso);
  return (
    <section className="k" aria-labelledby="bookings-today">
      <div className="hd title" id="bookings-today">Bookings today <span className="mono">{rows.length}</span></div>
      {appts.isError ? <Retry what="Bookings" onRetry={() => void appts.refetch()} /> : rows.length === 0 ? (
        <p className="quiet">{appts.isPending ? 'Loading…' : 'No bookings today.'}</p>
      ) : (
        <div className="slots">
          {rows.slice(0, 4).map((a) => {
            const minutes = Math.round((Date.parse(a.endsAt) - Date.parse(a.startsAt)) / 60_000);
            const length = minutes >= 60 && minutes % 60 === 0 ? `${minutes / 60} h` : `${minutes} min`;
            return (
              <Link key={a.id} to="/bookings" className="slot" style={{ color: 'inherit', textDecoration: 'none' }}>
                <span className="tm mono">{hhmm(a.startsAt)}</span>
                <div className={a === current ? 'bk now' : 'bk'}><b>{a.service.name}</b><small>{customerLabel(a.customer)} · {length}</small></div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

function OrdersThisWeek(): React.JSX.Element {
  const report = useReport(30);
  const week = (report.data?.series ?? []).slice(-7);
  const total = week.reduce((sum, d) => sum + d.orders, 0);
  return (
    <section className="k" aria-label="Orders this week">
      <div className="hd">Orders this week <span className="mono">{report.data ? total : ''}</span></div>
      <div style={{ marginTop: 18 }}><Bars values={week.map((d) => d.orders)} width={324} height={92} gap={10} r={7} /></div>
      <div className="wk mono" aria-hidden="true">
        {week.map((d) => <span key={d.date}>{new Date(d.date).toLocaleDateString('en-GB', { weekday: 'short' }).toUpperCase()}</span>)}
      </div>
    </section>
  );
}

function OverviewGrid({ inbox }: { inbox: boolean }): React.JSX.Element {
  const money = canAccessRevenue();
  const business = useBusiness(can('settings.read'));
  const features = workspaceFeatures(business.data);
  const bookings = features.bookings === true;
  const jobsNav = getNavItem('/jobs');
  const jobs = features.jobs === true && (!jobsNav || mayOpenNavigation(jobsNav, getUserRole()));
  return (
    <div className="dgrid">
      {money && <Takings />}
      <OrdersToday wide={!money} />
      {inbox && <NeedsYou />}
      <RecentOrders full={!bookings && !money && !jobs} />
      {(bookings || money || jobs) && (
        <div className="rail">
          {bookings && <BookingsToday />}
          {jobs && <DropOffsDue />}
          {money && <OrdersThisWeek />}
        </div>
      )}
    </div>
  );
}

/** Ctrl K or ⌘K jumps to the search box, as the hint in it says. */
function useSearchShortcut(ref: React.RefObject<HTMLInputElement>): void {
  useEffect(() => {
    function onKey(event: KeyboardEvent): void {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        ref.current?.focus();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ref]);
}

export default function DashboardPage(): React.JSX.Element {
  const owner = isOwner();
  const navigate = useNavigate();
  const [view] = useTabParam('view', owner ? ownerViews : staffViews, 'overview');
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const messages = getNavItem('/messages');
  const inbox = !messages || mayOpenNavigation(messages, getUserRole());
  const needs = useConversations('needs_you', '', 'all', inbox);
  const waiting = (needs.data?.pages[0]?.conversations.length ?? 0) > 0;
  const desktop = useIsDesktop();
  useRealtimeOrders();
  useSearchShortcut(searchRef);

  function search(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const q = query.trim();
    navigate(q ? `/orders?search=${encodeURIComponent(q)}` : '/orders');
  }

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();

  if (!desktop && view === 'overview') {
    const first = needs.data?.pages[0];
    return (
      <PhoneHome needs={inbox ? { count: first?.conversations.length ?? 0, more: Boolean(first?.nextCursor) } : null}>
        {owner && (
          <nav className="views" aria-label="Overview workspace">
            {ownerViews.map((v) => (
              <Link key={v} to={v === 'overview' ? '/dashboard' : `/dashboard?view=${v}`} aria-current={view === v ? 'page' : undefined}>{VIEW_LABELS[v]}</Link>
            ))}
          </nav>
        )}
        {owner && <WhatsAppFreeMeter />}
      </PhoneHome>
    );
  }

  return (
    <div className="em-dash">
      <header className="em-top">
        <h1>Overview</h1>
        <span className="date mono">{today}</span>
        <div className="acts">
          {owner && (
            <nav className="views" aria-label="Overview workspace">
              {ownerViews.map((v) => (
                <Link key={v} to={v === 'overview' ? '/dashboard' : `/dashboard?view=${v}`} aria-current={view === v ? 'page' : undefined}>{VIEW_LABELS[v]}</Link>
              ))}
            </nav>
          )}
          <form className="em-search" role="search" onSubmit={search}>
            <Icon name="search" size={17} />
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search orders, customers" aria-label="Search orders and customers" />
            <kbd>Ctrl K</kbd>
          </form>
          {inbox && (
            <Link to="/messages?filter=needs_you" className="em-iconbtn" aria-label={waiting ? 'Chats are waiting for you' : 'Messages'}>
              <Icon name="bell" size={18} />{waiting && <i />}
            </Link>
          )}
          {can('orders.create') && <BtnLink to="/orders?new=1" kind="ink" icon="plus" sm>New order</BtnLink>}
        </div>
      </header>

      {view === 'work' && owner && <Suspense fallback={<p role="status">Loading work center…</p>}><WorkCenter /></Suspense>}
      {view === 'insights' && owner && <Suspense fallback={<p role="status">Loading daily insights…</p>}><DailyInsight /></Suspense>}
      {view === 'overview' && (
        <>
          <OverviewGrid inbox={inbox} />
          {owner && <WhatsAppFreeMeter />}
        </>
      )}
    </div>
  );
}
