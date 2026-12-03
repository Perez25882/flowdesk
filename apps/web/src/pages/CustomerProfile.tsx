import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCustomerDetail, useUpdateCustomer, type CustomerProfile as Profile } from '@/hooks/useCustomers';
import { can } from '@/hooks/useAuth';
import { Avatar, Bars, Btn, BtnLink, Chip, Icon, OrderChip } from '@/components/ember/kit';
import { customerLabel, formatCurrency, formatPhone, timeAgo } from '@/lib/utils';

const METHOD_LABEL: Record<string, string> = {
  MOMO_MTN: 'MTN MoMo',
  MOMO_VODAFONE: 'Telecel Cash',
  MOMO_AIRTELTIGO: 'AirtelTigo Money',
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank transfer',
  OTHER: 'Other',
};

const DAY = 86_400_000;
const short = (amount: number): string => formatCurrency(amount).replace(/\.00$/, '');

/** Spend in each of the last six calendar months, from the orders the profile carries. Cancelled orders do not count. */
export function monthlySpend(orders: Profile['orders'], now = new Date()): { label: string; total: number }[] {
  return Array.from({ length: 6 }, (_, i) => {
    const month = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const total = orders
      .filter((o) => o.status !== 'CANCELLED')
      .filter((o) => { const d = new Date(o.createdAt); return d.getFullYear() === month.getFullYear() && d.getMonth() === month.getMonth(); })
      .reduce((sum, o) => sum + Number(o.totalAmount), 0);
    return { label: month.toLocaleDateString('en-GB', { month: 'short' }).slice(0, 3).toUpperCase(), total };
  });
}

function since(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / DAY);
  return days <= 0 ? 'Today' : days === 1 ? '1 day' : `${days} days`;
}

/**
 * One customer, as the right side of the customers mock: a dark header with
 * who they are and what they are worth, then their orders and spend, how the
 * shop treats them, and the team's notes. Editing is an explicit mode with
 * Save and Cancel; the two flags take effect the moment they are flipped.
 */
export default function CustomerProfile({ id }: { id: string }): React.JSX.Element {
  const navigate = useNavigate();
  const { data: customer, isLoading, isError, refetch } = useCustomerDetail(id);
  const updateCustomer = useUpdateCustomer();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsInput, setTagsInput] = useState('');

  if (isLoading) return <div className="empty" role="status">Loading customer…</div>;
  if (isError && !customer) {
    return (
      <div className="empty" role="alert">
        <b>This customer could not load</b>
        <Btn kind="line" sm icon={null} onClick={() => void refetch()}>Try again</Btn>
      </div>
    );
  }
  if (!customer) {
    return (
      <div className="empty">
        <b>Customer not found</b>
        This record may have been removed.
        <BtnLink to="/customers" kind="line" sm icon={null}>Back to customers</BtnLink>
      </div>
    );
  }

  const label = customerLabel(customer);
  const owes = customer.outstandingBalance ?? 0;
  const last = customer.orders[0];
  const spend = monthlySpend(customer.orders);

  function beginEdit(): void {
    setName(customer!.name ?? '');
    setNotes(customer!.notes ?? '');
    setTagsInput(customer!.tags.join(', '));
    setEditing(true);
  }

  function setFlag(data: { vip?: boolean; blacklisted?: boolean }): void {
    updateCustomer.mutate({ id: customer!.id, data });
  }

  function handleSave(event: React.FormEvent): void {
    event.preventDefault();
    updateCustomer.mutate(
      {
        id: customer!.id,
        data: {
          name: name.trim() || null,
          notes: notes.trim() || null,
          tags: tagsInput.split(',').map((t) => t.trim()).filter(Boolean),
        },
      },
      { onSuccess: () => setEditing(false) },
    );
  }

  function toggleBlock(): void {
    // Blocking stops the assistant replying to this person at all, so it is confirmed rather than flicked.
    if (!customer!.blacklisted && !window.confirm(
      `Block ${customer!.name ?? 'this customer'}?\n\nTheir messages will still be saved, but Flowdesk will stop replying to them automatically. You can undo this at any time.`,
    )) return;
    setFlag({ blacklisted: !customer!.blacklisted });
  }

  return (
    <>
      <div className="hero">
        <div className="g" />
        <Link to="/customers" className="back"><Icon name="left" size={14} /> All customers</Link>
        <div className="hrow">
          <Avatar name={label} size={64} />
          <div>
            <h2>{label}</h2>
            <small>
              <span className="mono">{formatPhone(customer.waNumber)}</span>
              {customer.lastInteractionAt && ` · last heard from ${timeAgo(customer.lastInteractionAt)}`}
            </small>
          </div>
          <div className="acts">
            <a className="btn btn-ghost sm" href={`https://wa.me/${customer.waNumber.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer">
              <span>Open in WhatsApp</span><span className="btn-i"><Icon name="chat" size={14} sw={1.75} /></span>
            </a>
            {can('orders.create') && <BtnLink to="/orders?new=1" kind="sig" sm icon="plus">New order</BtnLink>}
          </div>
        </div>
        {(customer.vip || customer.blacklisted || owes > 0 || customer.tags.length > 0) && (
          <div className="tags">
            {customer.vip && <Chip tone="dark">Regular customer</Chip>}
            {customer.blacklisted && <Chip tone="canc">Blocked</Chip>}
            {owes > 0 && <Chip tone="pend">Owes {formatCurrency(owes)}</Chip>}
            {customer.tags.map((t) => <Chip key={t} tone="dark">{t}</Chip>)}
          </div>
        )}
        <div className="stats">
          <div><span>ORDERS</span><b className="num">{customer.totalOrders}</b></div>
          <div><span>SPENT</span><b className="num" title={formatCurrency(customer.totalSpend)}>{short(customer.totalSpend)}</b></div>
          <div><span>AVERAGE</span><b className="num">{customer.totalOrders > 0 ? short(Math.round(customer.totalSpend / customer.totalOrders)) : '–'}</b></div>
          <div><span>LAST ORDER</span><b>{last ? since(last.createdAt) : 'None yet'}</b></div>
        </div>
      </div>

      <div className="body">
        <div>
          <div className="sec">
            <div className="hd">
              <h3 className="h3">Orders</h3>
              {customer.orders.length > 0 && (
                <Link to={`/orders?search=${encodeURIComponent(customer.name ?? customer.waNumber)}`}>View all <Icon name="right" size={14} /></Link>
              )}
            </div>
            {customer.orders.length === 0 ? <p className="none">Nothing ordered yet.</p> : (
              <table>
                <thead><tr><th>Order</th><th className="plc">Placed</th><th>Status</th><th className="r">Total</th></tr></thead>
                <tbody>
                  {customer.orders.map((order) => (
                    <tr key={order.id} onClick={() => navigate(`/orders?order=${order.id}`)}>
                      <td><Link className="oid" to={`/orders?order=${order.id}`} onClick={(e) => e.stopPropagation()}>#{order.referenceNumber}</Link></td>
                      <td className="mu plc">{new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                      <td><OrderChip status={order.status} /></td>
                      <td className="r num"><b>{formatCurrency(order.totalAmount)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {customer.orders.length > 0 && (
            <div className="sec">
              <div className="hd"><h3 className="h3">Spend, last 6 months</h3></div>
              <div role="img" aria-label={spend.map((m) => `${m.label} ${short(m.total)}`).join(', ')}>
                <Bars values={spend.map((m) => m.total)} width={500} height={90} gap={14} r={8}
                  hi={spend.map((m) => m.total > 0).lastIndexOf(true)} />
              </div>
              <div className="months mono" aria-hidden="true">{spend.map((m) => <span key={m.label}>{m.label}</span>)}</div>
            </div>
          )}

          <div className="sec">
            <div className="hd"><h3 className="h3">Payments</h3></div>
            {customer.payments.length === 0 ? <p className="none">Nothing paid yet.</p> : (
              <div className="pays">
                {customer.payments.map((payment) => {
                  const refund = payment.direction === 'OUT';
                  return (
                    <div key={payment.id} className="pay">
                      <span>
                        <span className={`num${refund ? ' out' : ''}`}>{refund ? '−' : ''}{formatCurrency(payment.amount)}</span>
                        <small>{refund ? 'Refund · ' : ''}{METHOD_LABEL[payment.method] ?? payment.method} · {timeAgo(payment.createdAt)}</small>
                      </span>
                      {payment.voidedAt ? <Chip tone="canc">Voided</Chip>
                        : payment.confidence === 'CLAIMED' ? <Chip tone="pend">{refund ? 'Refund claimed' : 'Unconfirmed'}</Chip>
                          : <Chip tone="done">{refund ? 'Refund confirmed' : 'Confirmed'}</Chip>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="sec">
            <div className="hd"><h3 className="h3">How we treat them</h3></div>
            <div className="treat">
              <button type="button" role="switch" className="tr" aria-checked={customer.vip} disabled={updateCustomer.isPending}
                onClick={() => setFlag({ vip: !customer.vip })}>
                <span><b>Regular customer</b><small>Marked on every order, so whoever packs knows</small></span>
                <span className="sw" aria-hidden="true" />
              </button>
              <button type="button" role="switch" className="tr" aria-checked={customer.blacklisted} disabled={updateCustomer.isPending}
                onClick={toggleBlock}>
                <span><b>Block this customer</b><small>Messages are kept; Flowdesk stops replying</small></span>
                <span className="sw" aria-hidden="true" />
              </button>
            </div>
            {updateCustomer.isError && !editing && <p role="alert" className="err">{updateCustomer.error.message}</p>}
          </div>

          <div className="sec">
            <div className="hd">
              <h3 className="h3">{editing ? 'Edit details' : 'Notes'}</h3>
              {!editing && <Btn kind="line" sm icon={null} onClick={beginEdit}>Edit</Btn>}
            </div>
            {editing ? (
              <form className="edit" onSubmit={handleSave}>
                <label>Name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="What do you call them?" /></label>
                <label>Tags<input value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder="wholesale, pays late, Kumasi" /><small>Separate with commas.</small></label>
                <label>Notes<textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything worth remembering." /></label>
                {updateCustomer.isError && <p role="alert" className="err">{updateCustomer.error.message}</p>}
                <div className="row">
                  <Btn type="submit" kind="ink" sm icon="check" disabled={updateCustomer.isPending}>{updateCustomer.isPending ? 'Saving…' : 'Save changes'}</Btn>
                  <Btn kind="line" sm icon={null} onClick={() => setEditing(false)}>Cancel</Btn>
                </div>
              </form>
            ) : customer.notes ? <p className="note">{customer.notes}</p> : <p className="none">No notes yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
