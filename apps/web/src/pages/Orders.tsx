import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { OrderStatus } from '@/types/order';
import { useRealtimeOrders } from '@/hooks/useRealtimeOrders';
import OrderBoard from '@/components/orders/OrderBoard';
import OrderTable from '@/components/orders/OrderTable';
import OrderDetailDrawer from '@/components/orders/OrderDetailDrawer';
import ManualOrderModal from '@/components/orders/ManualOrderModal';
import { ORDER_STATUS_ORDER } from '@/components/orders/status';
import {
  useOrderCounts,
  useOrderList,
  useOrderStats,
  ORDER_PAGE_SIZE,
  type OrderListFilter,
} from '@/hooks/useOrders';
import { useStaff } from '@/hooks/useStaff';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { can, isOwner } from '@/hooks/useAuth';
import { useBusiness } from '@/hooks/useBusiness';
import CommercePanel from '@/components/shared/CommercePanel';
import { Btn, BtnLink, Icon, orderStatusLabel } from '@/components/ember/kit';
import { StateCard } from '@/components/ember/State';
import { SkeletonRows } from '@/components/ui/Skeleton';
import '@/styles/ember/orders.css';

type View = 'list' | 'board';

const EMPTY_COPY: Record<OrderListFilter, string> = {
  ALL: 'Orders appear here as customers place them on WhatsApp.',
  PENDING: 'Nothing waiting to be confirmed.',
  CONFIRMED: 'Nothing confirmed yet.',
  PROCESSING: 'Nothing being packed.',
  DISPATCHED: 'Nothing on the way.',
  FULFILLED: 'Nothing delivered yet.',
  CANCELLED: 'Nothing cancelled.',
};

/**
 * Orders, as the approved mock: a head row with today's count, the board/list
 * switch and New order; a status switch with counts; search and the staff
 * filter; then the table, with the order drawer over it.
 *
 * The list is the default because it can be searched and paged; the board is
 * there for working through today's dozen.
 */
export default function OrdersPage(): React.JSX.Element {
  const [params] = useSearchParams();
  if (params.get('workspace') === 'quotes' && can('orders.create')) return (
    <div className="em-page em-orders">
      <div className="em-top"><h1>Quotes</h1><div className="acts"><Link className="quotes" to="/orders">Back to orders</Link></div></div>
      <CommercePanel section="quotes" />
    </div>
  );
  return <OrderList />;
}

function OrderList(): React.JSX.Element {
  const [params, setParams] = useSearchParams();
  const selectedOrderId = params.get('order');
  const mayCreate = can('orders.create');
  const { data: business } = useBusiness();
  const mayFilterStaff = can('staff.read');
  const [staffId, setStaffId] = useState('');
  const [search, setSearch] = useState(() => params.get('search') ?? '');
  const query = useDebouncedValue(search, 250);

  const view: View = params.get('view') === 'board' ? 'board' : 'list';
  const status = (params.get('status') ?? 'ALL') as OrderListFilter;
  const page = Math.max(1, Number(params.get('page') ?? '1') || 1);

  const { data: staffList = [] } = useStaff(mayFilterStaff);
  useRealtimeOrders();

  const today = useOrderStats('today');
  const counts = useOrderCounts({ search: query, staffId: staffId || undefined });
  const list = useOrderList({ status, search: query, page, staffId: staffId || undefined });

  function update(next: Record<string, string | null>): void {
    const merged = new URLSearchParams(params);
    for (const [key, value] of Object.entries(next)) {
      if (value === null) merged.delete(key);
      else merged.set(key, value);
    }
    setParams(merged);
  }

  const filters: OrderListFilter[] = ['ALL', ...(ORDER_STATUS_ORDER as readonly OrderStatus[])];
  const meta = list.data?.meta;
  const orders = list.data?.data ?? [];
  const from = meta && meta.total > 0 ? (meta.page - 1) * ORDER_PAGE_SIZE + 1 : 0;
  const to = meta ? Math.min(meta.page * ORDER_PAGE_SIZE, meta.total) : 0;

  return (
    <div className="em-page em-orders">
      <div className="em-top">
        <h1>Orders</h1>
        {today.data && <span className="cnt mono">{today.data.totalOrders} TODAY</span>}
        <div className="acts">
          {mayCreate && <Link to="/orders?workspace=quotes" className="quotes">Quotes</Link>}
          <div className="em-seg" role="group" aria-label="Choose how orders are shown">
            <button type="button" aria-pressed={view === 'board'} onClick={() => update({ view: 'board', page: null })}>Board</button>
            <button type="button" aria-pressed={view === 'list'} onClick={() => update({ view: null, page: null })}>List</button>
          </div>
          {mayCreate && <ManualOrderModal />}
        </div>
      </div>

      <div className="tools">
        {view === 'list' && (
          <div className="em-seg" role="tablist" aria-label="Filter orders by status">
            {filters.map((value) => {
              const count = counts.data?.[value];
              return (
                <button key={value} type="button" role="tab" aria-selected={status === value}
                  onClick={() => update({ status: value === 'ALL' ? null : value, page: null })}>
                  {value === 'ALL' ? 'All' : orderStatusLabel(value)}
                  {count !== undefined && count > 0 && <em className={value === 'PENDING' ? 'hot' : undefined}>{count}</em>}
                </button>
              );
            })}
          </div>
        )}
        <div className="right">
          {view === 'list' && (
            <label className="em-search">
              <Icon name="search" size={17} />
              <input type="search" value={search} placeholder="Search name, order or phone" aria-label="Search orders"
                onChange={(event) => {
                  setSearch(event.target.value);
                  // A new search restarts at the first page; page 7 of the old results would be empty.
                  if (page !== 1) update({ page: null });
                }} />
            </label>
          )}
          {mayFilterStaff && (
            <span className="em-fbtn">
              <Icon name="filter" size={16} />
              {staffId ? staffList.find((m) => m.id === staffId)?.name ?? 'Filters' : 'Filters'}
              {staffId && <em>1</em>}
              <select aria-label="Filter orders by assigned staff member" value={staffId} onChange={(event) => setStaffId(event.target.value)}>
                <option value="">Everyone</option>
                {staffList.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
            </span>
          )}
        </div>
      </div>

      {view === 'board' ? (
        <div className="board">
          <OrderBoard onSelectOrder={(order) => update({ order: order.id })} staffId={staffId} />
        </div>
      ) : (
        <div className="tbl">
          <div className="core">
            {list.isLoading ? (
              <SkeletonRows count={8} className="p-4" />
            ) : list.error ? (
              <p className="msg" role="alert">Orders didn&apos;t load.<button type="button" onClick={() => void list.refetch()}>Try again</button></p>
            ) : orders.length === 0 ? (
              !query.trim() && status === 'ALL' ? (
                <StateCard art="rows" title="No orders yet" actions={(mayCreate || (isOwner() && business && !business.waWebhookVerified)) && <>
                  {mayCreate && <Btn kind="ink" sm icon="plus" onClick={() => update({ new: crypto.randomUUID() })}>New order</Btn>}
                  {isOwner() && business && !business.waWebhookVerified && <BtnLink to="/settings" kind="line" sm icon={null}>Connect WhatsApp</BtnLink>}
                </>}>
                  When a customer says yes in the chat, the order lands here.{mayCreate && ' You can also add one by hand.'}
                </StateCard>
              ) : <p className="msg">{query.trim() ? <>No orders match &ldquo;{query}&rdquo;.</> : EMPTY_COPY[status]}</p>
            ) : (
              <OrderTable orders={orders} selectedId={selectedOrderId} onSelect={(order) => update({ order: order.id })} />
            )}
            {meta && meta.total > ORDER_PAGE_SIZE && (
              <div className="pager">
                <span className="num">{from}–{to} of {meta.total}</span>
                <div>
                  <Btn kind="line" sm icon={null} disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</Btn>
                  <Btn kind="line" sm icon={null} disabled={page >= meta.totalPages} onClick={() => update({ page: String(page + 1) })}>Next</Btn>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <OrderDetailDrawer orderId={selectedOrderId} onClose={() => update({ order: null })} />
    </div>
  );
}
