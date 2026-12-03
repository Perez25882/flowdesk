import type { OrderWithRelations } from '@/types/order';
import { Avatar, Chip, Icon, OrderChip } from '@/components/ember/kit';
import { itemsLine, paymentChip, placedAt } from '@/lib/order-display';
import { customerLabel, formatCurrency } from '@/lib/utils';

/**
 * Orders as rows, laid out as the approved mock: who, what, where it is going,
 * whether it is paid, where it is, how much, when.
 *
 * The whole row opens the order for a mouse; the order number is a real button,
 * so the same row is reachable by keyboard and read out properly.
 */
export default function OrderTable({
  orders,
  selectedId,
  onSelect,
}: {
  orders: OrderWithRelations[];
  selectedId?: string | null;
  onSelect: (order: OrderWithRelations) => void;
}): React.JSX.Element {
  const now = new Date();
  return (
    <table>
      <thead>
        <tr>
          <th>Order</th>
          <th>Customer</th>
          <th className="hide-md">Delivery</th>
          <th className="hide-sm">Payment</th>
          <th>Status</th>
          <th className="r">Total</th>
          <th className="r hide-sm">Placed</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => {
          const name = customerLabel(order.customer, 'Unknown customer');
          const pay = paymentChip(order);
          const when = placedAt(order.createdAt, now);
          const cls = [order.id === selectedId && 'sel', order.status === 'CANCELLED' && 'off'].filter(Boolean).join(' ');
          return (
            <tr key={order.id} className={cls || undefined} onClick={() => onSelect(order)}>
              <td>
                <button type="button" className="mono oid" aria-label={`Open order ${order.referenceNumber}`}
                  onClick={(event) => { event.stopPropagation(); onSelect(order); }}>
                  #{order.referenceNumber}
                </button>
              </td>
              <td>
                <div className="who">
                  <Avatar name={name} size={28} />
                  <div><b>{name}</b><small>{itemsLine(order.items ?? []) || 'No items'}</small></div>
                </div>
              </td>
              <td className="z hide-md"><Icon name="truck" size={14} />{order.deliveryArea ?? '—'}</td>
              <td className="hide-sm"><Chip tone={pay.tone}>{pay.label}</Chip></td>
              <td><OrderChip status={order.status} /></td>
              <td className="r num"><b>{order.totalAmount !== undefined ? formatCurrency(Number(order.totalAmount)) : '—'}</b></td>
              <td className="r mono t hide-sm">{when.day === 'Today' ? when.time : when.day}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
