import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useBusiness } from '@/hooks/useBusiness';
import { can, canAccessRevenue, getUserRole } from '@/hooks/useAuth';
import { useOrderStats } from '@/hooks/useOrders';
import { useReport } from '@/hooks/useReports';
import { useAppointments } from '@/hooks/useBookings';
import { getNavItem, mayOpenNavigation, workspaceFeatures } from '@/config/navigation';
import DropOffsDue from '@/components/dashboard/DropOffsDue';
import { customerLabel } from '@/lib/utils';
import { Avatar, LineChart } from '@/components/ember/kit';

const hhmm = (iso: string): string => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

function Takings(): React.JSX.Element {
  const report = useReport(30);
  const series = report.data?.series ?? [];
  const [whole, pesewas] = (series[series.length - 1]?.revenue ?? 0)
    .toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split('.');
  return (
    <Link to="/reports" className="k">
      <div className="l">Takings today</div>
      {report.isError ? <p className="quiet">Takings could not load.</p>
        : <div className="v num"><sup>GHS</sup>{whole}<span>.{pesewas}</span></div>}
      <div className="chart"><LineChart values={series.slice(-10).map((d) => d.revenue)} width={319} height={70} id="home-takings" /></div>
    </Link>
  );
}

function NextBooking(): React.JSX.Element | null {
  const [range] = useState(() => {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const end = new Date(start); end.setDate(end.getDate() + 1);
    return [start.toISOString(), end.toISOString()] as const;
  });
  const appts = useAppointments(range[0], range[1]);
  const now = new Date().toISOString();
  const next = (appts.data ?? []).filter((a) => a.status !== 'CANCELLED' && a.status !== 'NO_SHOW' && a.endsAt > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  if (!appts.data) return null;
  return (
    <Link to="/bookings" className="k nb">
      <div className="l">Next booking{next && <span className="mono">{hhmm(next.startsAt)}</span>}</div>
      {next ? <><b>{next.service.name}</b><small>{customerLabel(next.customer)}</small></> : <small>Nothing else booked today.</small>}
    </Link>
  );
}

/**
 * The overview on a phone, as the approved mobile mock: today's date and the
 * shop, takings with its line, orders and the chats that need you side by
 * side, and the next booking. Each card opens the page behind it.
 */
export default function PhoneHome({ needs, children }: {
  /** Chats waiting on a person, or null when this role has no inbox. */
  needs: { count: number; more: boolean } | null;
  children?: ReactNode;
}): React.JSX.Element {
  const business = useBusiness(can('settings.read'));
  const stats = useOrderStats('today');
  const features = workspaceFeatures(business.data);
  const bookings = features.bookings === true;
  const jobsNav = getNavItem('/jobs');
  const jobs = features.jobs === true && (!jobsNav || mayOpenNavigation(jobsNav, getUserRole()));
  const today = new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase();
  const who = business.data?.ownerName || business.data?.name || 'You';

  return (
    <div className="em-dash em-home">
      <header className="mh">
        <div><span className="mono">{today}</span><h1>{business.data?.name ?? 'Today'}</h1></div>
        <Avatar name={who} size={40} tone={0} />
      </header>
      {canAccessRevenue() && <Takings />}
      <div className={needs ? 'two' : undefined}>
        <Link to="/orders" className="k"><div className="l">Orders</div><div className="v num">{stats.data?.totalOrders ?? '—'}</div></Link>
        {needs && (
          <Link to="/messages?filter=needs_you" className="k hot">
            <div className="l">Needs you</div><div className="v num">{needs.count}{needs.more ? '+' : ''}</div>
          </Link>
        )}
      </div>
      {bookings && <NextBooking />}
      {jobs && <DropOffsDue compact />}
      {children}
    </div>
  );
}
