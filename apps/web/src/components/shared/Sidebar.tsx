import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getGroupedNavItems, workspaceFeatures } from '@/config/navigation';
import { getUserRole, isOwner, useLogout } from '@/hooks/useAuth';
import { useBadges } from '@/hooks/useBadges';
import { useBillingState } from '@/hooks/useBilling';
import { useBusiness } from '@/hooks/useBusiness';
import { useSSE } from '@/hooks/useSSE';
import { Avatar, EmLogo, Icon, initialsOf, type IconName } from '@/components/ember/kit';
import { cn } from '@/lib/utils';

/**
 * The sidebar from the approved dashboard mock: logo, the business card, the
 * nav in three runs split by rules, plan usage, and who is signed in.
 *
 * Business identity sits at the top: staff can belong to more than one
 * business, and recording a payment against the wrong shop is the mistake this
 * guards against.
 */

/** Config icon names to Ember icons. A missing entry falls back to the grid, never a crash. */
const ICONS: Record<string, IconName> = {
  LayoutDashboard: 'grid',
  ShoppingCart: 'receipt',
  MessageSquare: 'chat',
  Users: 'users',
  CalendarDays: 'calendar',
  Clock: 'clock',
  Package: 'box',
  Wallet: 'card',
  BarChart3: 'chart',
  UserCog: 'team',
  Settings2: 'sliders',
};

const ROLE_LABEL: Record<string, string> = {
  MANAGER: 'Manager',
  OPERATIONS: 'Operations',
  DELIVERY: 'Delivery',
};

/** Conversations used this month, as in the mock. Owners only: it is the plan's meter. */
function Usage(): React.JSX.Element | null {
  const { data } = useBillingState();
  const used = data?.usage.conversations;
  if (!used || used.limit === null) return null;
  const share = Math.min(100, Math.round((used.used / Math.max(1, used.limit)) * 100));
  return (
    <Link to="/settings" className="usage">
      <div className="label">Conversations</div>
      <div className="row">
        <b className="num">{used.used.toLocaleString('en-GH')}</b>
        <small>of {used.limit.toLocaleString('en-GH')} this month</small>
      </div>
      <div className="meter" role="meter" aria-label="Conversations used this month"
        aria-valuemin={0} aria-valuemax={used.limit} aria-valuenow={used.used}>
        <i style={{ width: `${share}%` }} />
      </div>
    </Link>
  );
}

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }): React.JSX.Element {
  const location = useLocation();
  const navigate = useNavigate();
  const role = getUserRole();
  const owner = isOwner();
  const { data: business } = useBusiness();
  const groups = getGroupedNavItems(role, workspaceFeatures(business));
  const { data: badges } = useBadges();
  const { connected } = useSSE();
  const logout = useLogout();

  const badgeByPath = useMemo(() => {
    const map: Record<string, { count: number; hot: boolean }> = {};
    for (const group of groups) {
      for (const item of group.items) {
        if (item.badge === 'pendingOrders') map[item.path] = { count: badges?.pendingOrders ?? 0, hot: false };
        if (item.badge === 'reviewMessages') map[item.path] = { count: badges?.unreadConversations ?? 0, hot: true };
      }
    }
    return map;
  }, [groups, badges]);

  const plan = business?.plan && business.plan !== 'SUSPENDED'
    ? `${business.plan.charAt(0)}${business.plan.slice(1).toLowerCase()} plan` : 'Flowdesk';
  const person = owner ? business?.ownerName || 'Owner' : 'Team member';
  const roleLabel = owner ? 'Owner' : ROLE_LABEL[role ?? ''] ?? 'Staff';

  function handleLogout(): void {
    logout.mutate(undefined, { onSettled: () => navigate('/login', { replace: true }) });
  }

  return (
    <aside aria-label="Main" className="em-side">
      <Link to="/dashboard" className="home" aria-label="Flowdesk, overview" onClick={onNavigate}>
        <EmLogo size={26} text={18} />
      </Link>

      <Link to={owner ? '/settings' : '/dashboard'} className="shop" onClick={onNavigate}>
        <span className="sq" aria-hidden="true">{business ? initialsOf(business.name) : ''}</span>
        <div><b>{business?.name ?? 'Your business'}</b><small>{plan}</small></div>
        <Icon name="down" size={16} />
      </Link>

      <nav aria-label="Workspaces" style={{ display: 'contents' }}>
        {groups.map((group, index) => (
          <div key={group.id} style={{ display: 'contents' }}>
            {index > 0 && <div className="sep" aria-hidden="true" />}
            {group.items.map((item) => {
              const active = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
              const badge = badgeByPath[item.path];
              const count = badge?.count ?? 0;
              return (
                <Link key={item.path} to={item.path} onClick={onNavigate}
                  className={cn('nav', active && 'on')} aria-current={active ? 'page' : undefined}>
                  <Icon name={ICONS[item.icon] ?? 'grid'} size={18} />
                  <span>{item.label}</span>
                  {count > 0 && <em className={cn(badge?.hot && 'hot')}>{count > 99 ? '99+' : count}</em>}
                  {count > 0 && <span className="sr-only">{`, ${count} needing attention`}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {owner && <Usage />}

      <div className="me">
        <Avatar name={person} size={34} tone={0} />
        <div>
          <b>{person}</b>
          <small aria-live="polite" title={connected ? 'Live. New orders appear without refreshing.' : 'Reconnecting. New orders may be delayed.'}>
            {roleLabel} <i className={cn(!connected && 'off')} aria-hidden="true" />{connected ? 'Live' : 'Reconnecting'}
          </small>
        </div>
        <button type="button" className="out" onClick={handleLogout} disabled={logout.isPending} aria-label="Sign out" title="Sign out">
          <Icon name="logout" size={17} />
        </button>
      </div>
    </aside>
  );
}
