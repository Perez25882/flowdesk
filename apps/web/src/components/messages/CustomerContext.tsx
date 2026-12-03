import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useCustomerDetail } from '@/hooks/useCustomers';
import { apiFetch } from '@/lib/api';
import { customerLabel, formatCurrency, formatPhone } from '@/lib/utils';
import { Avatar, OrderChip } from '@/components/ember/kit';

interface LinkedWork {
  orders: { id: string; referenceNumber: string; status: string }[];
  visits: { appointmentId: string; state: string; appointment: { reference: string } }[];
  invoices: { id: string; reference: string }[];
  cases: { id: string; kind: string; state: string }[];
}

const words = (value: string): string => value.toLowerCase().replaceAll('_', ' ');

/**
 * The right column of the mock: who this customer is to the shop, so a reply
 * can be written without leaving the conversation. Orders, spend, the last
 * order, the team's note, and every piece of open work linked to them.
 */
export default function CustomerContext({ customerId }: { customerId: string }): React.JSX.Element {
  const profile = useCustomerDetail(customerId);
  const work = useQuery({
    queryKey: ['conversations', 'context', customerId],
    queryFn: () => apiFetch<LinkedWork>('/conversations/' + encodeURIComponent(customerId) + '/context'),
  });
  const customer = profile.data;
  const last = customer?.orders[0];
  const links = work.data && [
    ...work.data.orders.filter((item) => item.id !== last?.id).map((item) => ({ ref: '#' + item.referenceNumber, status: words(item.status),
      href: '/orders?order=' + encodeURIComponent(item.id) })),
    ...work.data.visits.map((item) => ({ ref: item.appointment.reference, status: words(item.state),
      href: '/bookings?view=operations&visit=' + encodeURIComponent(item.appointmentId) })),
    ...work.data.invoices.map((item) => ({ ref: item.reference, status: 'invoice', href: '/payments?view=invoices&invoice=' + encodeURIComponent(item.id) })),
    ...work.data.cases.map((item) => ({ ref: words(item.kind) + ' case', status: words(item.state),
      href: '/messages?view=cases&case=' + encodeURIComponent(item.id) })),
  ];

  return (
    <aside className="cx2" aria-label="About this customer">
      {profile.isLoading && <p className="note-line">Loading customer…</p>}
      {profile.isError && <p className="pf"><small>Customer details are not available to your role.</small></p>}
      {customer && (
        <>
          <div className="pf">
            <Avatar name={customer.name ?? '?'} size={64} />
            <b>{customerLabel(customer)}</b>
            <small className="mono">{formatPhone(customer.waNumber)}</small>
          </div>
          <div className="kv">
            <div><span className="label">Orders</span><b className="num">{customer.totalOrders}</b></div>
            <div><span className="label">Spent</span><b className="num" title={formatCurrency(customer.totalSpend)}>{formatCurrency(customer.totalSpend).replace(/\.00$/, '')}</b></div>
          </div>
          {customer.outstandingBalance > 0 && <p className="owes">Owes {formatCurrency(customer.outstandingBalance)}</p>}
          {last && (
            <div>
              <div className="label">Last order</div>
              <Link className="lo" to={`/orders?order=${last.id}`}>
                <span className="top"><span className="mono" style={{ fontSize: 12, color: 'var(--mute)' }}>#{last.referenceNumber}</span><OrderChip status={last.status} /></span>
                <span className="r"><span>{new Date(last.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span><span className="num">{formatCurrency(last.totalAmount)}</span></span>
              </Link>
            </div>
          )}
          {customer.notes && (
            <div><div className="label">Note from your team</div><p className="note">{customer.notes}</p></div>
          )}
        </>
      )}
      {links && links.length > 0 && (
        <div>
          <div className="label">Open work</div>
          <div className="work">
            {links.map((record) => <Link key={record.href} to={record.href}>{record.ref}<span>{record.status}</span></Link>)}
          </div>
        </div>
      )}
      {work.isError && <p className="note-line" role="alert">Linked work could not load.</p>}
    </aside>
  );
}
