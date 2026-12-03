import { lazy, Suspense } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, ClipboardList, MessageSquare, Wallet } from 'lucide-react';
import { useBusiness } from '@/hooks/useBusiness';
import { can, isOwner } from '@/hooks/useAuth';
import { useTabParam } from '@/hooks/useTabParam';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import { workspaceFeatures } from '@/config/navigation';
import { apiFetch } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import PageHeader from '@/components/shared/PageHeader';
import SetupChecklist from '@/components/shared/SetupChecklist';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';

const WorkCenter = lazy(() => import('@/components/shared/WorkCenter'));
const DailyInsight = lazy(() => import('@/components/shared/DailyInsight'));
const overviewTabs = [{ value: 'overview', label: 'Overview' }, { value: 'work', label: 'Work center' }, { value: 'insights', label: 'Daily insights' }] as const;
const ownerViews = ['overview', 'work', 'insights'] as const;
const staffViews = ['overview'] as const;

export interface WorkspaceOverview {
  orders: { received: number; pending: number; preparing: number; dispatched: number; fulfilled: number };
  visits: { upcoming: number; held: number; completed: number; missed: number; blocked: number } | null;
  care: { open: number } | null;
  money: { verifiedReceipts: string; outstandingInvoices: string; openInvoices: number } | null;
  decisions: { approvals: number; exceptions: number; completed: number } | null;
}

function MetricLink({ label, value, detail, to, icon: Icon }: {
  label: string; value: string | number; detail: string; to: string; icon: typeof Wallet;
}): React.JSX.Element {
  return <Link to={to} className="fd-panel group flex min-w-0 flex-col gap-4 p-5 transition-transform duration-slow ease-drawer
    hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
    <span className="flex items-center justify-between gap-2 text-sm font-medium text-text-secondary">
      <span className="flex items-center gap-2"><Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />{label}</span>
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background text-text-primary
        transition-colors duration-fast group-hover:bg-primary group-hover:text-primary-contrast">
        <ArrowUpRight className="size-4" strokeWidth={1.75} /></span>
    </span>
    <strong className="fd-figure break-words text-[2.5rem] font-light leading-none tracking-[-0.05em]">{value}</strong>
    <span className="text-sm text-text-muted">{detail}</span>
  </Link>;
}

export default function DashboardPage(): React.JSX.Element {
  const owner = isOwner();
  const [view, setView] = useTabParam('view', owner ? ownerViews : staffViews, 'overview');
  const business = useBusiness(can('settings.read'));
  const features = workspaceFeatures(business.data);
  const summary = useQuery({
    queryKey: ['dashboard', 'overview'], queryFn: () => apiFetch<WorkspaceOverview>('/dashboard/overview'),
    enabled: view === 'overview', refetchInterval: 30_000,
  });
  useRealtimeOrders();
  const data = summary.data;
  return <div className="grid min-w-0 gap-5">
    <PageHeader title="Overview" description={business.data ? business.data.name + ' · Today' : 'Today'}
      actions={<Link to={features.service ? '/bookings?view=operations' : '/orders'} className="group inline-flex h-10 items-center gap-2.5
        rounded-full bg-primary pl-4 pr-1 text-sm font-medium text-primary-contrast focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        {features.service ? 'Open bookings' : 'Open orders & work'}
        <span aria-hidden="true" className="flex size-8 items-center justify-center rounded-full bg-white/[0.13] transition-transform duration-slow ease-drawer group-hover:translate-x-0.5">
          <ArrowUpRight className="size-4" strokeWidth={1.75} /></span>
      </Link>} />
    {owner && <Tabs label="Overview workspace" options={overviewTabs} value={view} onChange={setView} />}
    {view === 'work' && owner && <Suspense fallback={<p role="status">Loading work center…</p>}><WorkCenter /></Suspense>}
    {view === 'insights' && owner && <Suspense fallback={<p role="status">Loading daily insights…</p>}><DailyInsight /></Suspense>}
    {view === 'overview' && <>
      {owner && <SetupChecklist />}
      {summary.isPending && <p role="status">Loading your overview…</p>}
      {summary.isError && <div role="alert" className="fd-panel p-5">
        <p className="mb-2">The latest business figures could not load.</p>
        <Button variant="secondary" size="sm" onClick={() => void summary.refetch()}>Try again</Button>
      </div>}
      {data && <>
        {data.decisions && <section aria-labelledby="needs-attention" className="fd-ink relative overflow-hidden rounded-xl p-2">
          <h2 id="needs-attention" className="flex items-center gap-2.5 px-4 pb-2 pt-3 text-base font-medium">
            <span aria-hidden="true" className="size-2 rounded-full bg-accent shadow-[0_0_0_4px_rgba(255,90,31,0.25)]" />
            Needs your attention</h2>
          <div className="grid gap-1.5 sm:grid-cols-3">
            {([
              ['/dashboard?view=work&state=WAITING_OWNER_APPROVAL', data.decisions.approvals, 'Owner approvals'],
              ['/dashboard?view=work&state=REVIEW_REQUIRED', data.decisions.exceptions, 'Exceptions to review'],
              ['/dashboard?view=work&state=COMPLETED', data.decisions.completed, 'Completed today'],
            ] as const).map(([to, count, label]) => <Link key={label} to={to}
              className="flex flex-col gap-3 rounded-lg bg-surface-ink-raised p-4 text-sm text-text-on-ink-muted transition-colors
                hover:bg-white/[0.08] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              <strong className="fd-figure text-4xl font-light leading-none tracking-[-0.05em] text-text-on-ink">{count}</strong>{label}</Link>)}
          </div>
        </section>}
        <section aria-label="Business activity" className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {(!features.service || data.orders.received + data.orders.pending + data.orders.preparing + data.orders.dispatched > 0) &&
            <MetricLink label="Orders received" value={data.orders.received} detail={data.orders.pending + ' awaiting confirmation · ' + data.orders.preparing + ' in preparation'}
              to="/orders" icon={ClipboardList} />}
          {data.visits && features.bookings && <MetricLink label="Upcoming appointments" value={data.visits.upcoming}
            detail={'Next seven days · ' + data.visits.held + ' holds · ' + data.visits.blocked + ' blocked'} to="/bookings?view=operations" icon={CalendarDays} />}
          {data.money && <>
            <MetricLink label="Verified receipts today" value={formatCurrency(Number(data.money.verifiedReceipts))} detail="Independently verified payments"
              to="/payments" icon={Wallet} />
            <MetricLink label="Outstanding invoices" value={formatCurrency(Number(data.money.outstandingInvoices))} detail={data.money.openInvoices + ' with a balance'}
              to="/payments?view=invoices" icon={Wallet} />
          </>}
          {data.care && <MetricLink label="Open customer cases" value={data.care.open} detail="Waiting for a resolution" to="/messages?view=cases" icon={MessageSquare} />}
        </section>
        {data.orders.dispatched > 0 && <Link to="/orders?status=DISPATCHED" className="justify-self-start text-sm text-primary underline">
          View {data.orders.dispatched} orders out for delivery</Link>}
      </>}
    </>}
  </div>;
}
