import { useState } from 'react';
import type { OrderStatus, OrderWithRelations } from '@/types/order';
import { useOrderDetail, useUpdateOrderStatus, useAssignOrder } from '@/hooks/useOrders';
import {
  useCreatePaymentLink,
  usePaymentLinks,
  usePayoutStatus,
} from '@/hooks/usePayments';
import { useStaff } from '@/hooks/useStaff';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Avatar, Btn, BtnLink, Chip, Icon, OrderChip, orderStatusLabel } from '@/components/ember/kit';
import { getNavItem, mayOpenNavigation } from '@/config/navigation';
import { paymentChip, placedAt } from '@/lib/order-display';
import '@/styles/ember/orders.css';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
} from '@/components/ui/Dialog';
import { TextAreaField } from '@/components/ui/Field';
import ManualPaymentForm from '@/components/orders/ManualPaymentForm';
import { decodeToken } from '@/lib/api';
import { manualPaymentSlot } from '@/lib/manual-payment';
import DispatchPanel from '@/components/orders/DispatchPanel';
import OrderInvoice from '@/components/orders/OrderInvoice';
import { OrderReturns } from '@/components/orders/OrderReturns';
import { getUserRole, isManager, isOwner } from '@/hooks/useAuth';
import { Skeleton } from '@/components/ui/Skeleton';
import { customerLabel, formatCurrency, formatPhone } from '@/lib/utils';

interface OrderDetailDrawerProps {
  orderId: string | null;
  onClose: () => void;
}

/**
 * The order record.
 *
 * The single most consequential change here is that the primary action , 
 * "Confirm order", the reason the drawer was opened at all, used to sit at
 * the very bottom, below the items, the status history, the staff picker and
 * the payment form. On a phone that is four screens of scrolling to press one
 * button. It now lives in a footer pinned to the bottom of the sheet.
 *
 * Everything else follows one rule: what is true about the order comes first
 * (customer, items, money), what you can do to it comes last.
 */

const NEXT_ACTION: Record<OrderStatus, { label: string; next: OrderStatus } | null> = {
  PENDING: { label: 'Confirm order', next: 'CONFIRMED' },
  CONFIRMED: { label: 'Start packing', next: 'PROCESSING' },
  // PROCESSING keeps "delivered" as its one-tap next step: a shop that hands
  // the parcel over the counter never dispatches anything, and making them pass
  // through a delivery state they do not use would add a tap to every order.
  // Sending it out is a deliberate act with its own panel, which is where
  // DISPATCHED is entered from.
  PROCESSING: { label: 'Mark delivered', next: 'FULFILLED' },
  DISPATCHED: { label: 'Mark delivered', next: 'FULFILLED' },
  FULFILLED: null,
  CANCELLED: null,
};

/** A labelled block in the drawer, headed the way the mock heads "Timeline". */
function Section({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <section className="sect">
      <h3 className="label sh">{title}</h3>
      {children}
    </section>
  );
}

const ORDINAL = { zero: 'th', one: 'st', two: 'nd', few: 'rd', many: 'th', other: 'th' } as const;
const ordinal = (n: number): string => `${n}${ORDINAL[new Intl.PluralRules('en', { type: 'ordinal' }).select(n)]}`;

/** The mock's timeline: how the order came in, each move since, and the next step if it is still open. */
function Timeline({ order, next }: { order: OrderWithRelations; next: string | null }): React.JSX.Element {
  const moves = order.statusHistory.filter((entry) => entry.fromStatus !== null || entry.toStatus !== 'PENDING');
  return (
    <>
      <TimelineRow state="done" title={order.isManual ? 'Order entered by hand' : 'Order taken in chat'}
        sub={order.isManual ? 'Added from the desk' : 'The assistant took the details'} time={placedAt(order.createdAt).time} />
      {moves.map((entry) => (
        <TimelineRow key={entry.id} state={entry.toStatus === 'CANCELLED' ? 'stop' : 'done'}
          title={orderStatusLabel(entry.toStatus)} sub={entry.note ?? `By ${entry.changedBy ?? 'Flowdesk'}`}
          time={placedAt(entry.createdAt).time} />
      ))}
      {next && <TimelineRow state="now" title={next} sub="The next step" time="Now" />}
    </>
  );
}

function TimelineRow({ state, title, sub, time }: { state: 'done' | 'now' | 'stop'; title: string; sub: string; time: string }): React.JSX.Element {
  return (
    <div className={`tl ${state}`}>
      <span className="d">
        {state === 'done' && <Icon name="check" size={12} sw={2.4} />}
        {state === 'stop' && <Icon name="close" size={12} sw={2.4} />}
      </span>
      <div><b>{title}</b><small>{sub}</small></div>
      <span className="mono">{time}</span>
    </div>
  );
}

export default function OrderDetailDrawer({
  orderId,
  onClose,
}: OrderDetailDrawerProps): React.JSX.Element {
  const { data: order, isLoading } = useOrderDetail(orderId);
  const updateStatus = useUpdateOrderStatus();
  const assignOrder = useAssignOrder();
  const createLink = useCreatePaymentLink();
  const { data: payoutStatus } = usePayoutStatus();
  const { data: openLinks = [] } = usePaymentLinks(
    orderId ? { orderId, status: 'PENDING' } : {},
  );
  const { data: staffList = [] } = useStaff();

  const [assignStaffId, setAssignStaffId] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelError, setCancelError] = useState<string | null>(null);

  const paymentActor = decodeToken();
  const paymentSlot = order && paymentActor ? manualPaymentSlot(paymentActor.businessId, paymentActor.staffId, order.id) : null;
  const action = order ? NEXT_ACTION[order.status] : null;
  const totalAmount = order?.totalAmount;
  const amountPaid = order?.amountPaid;
  const remaining = Math.max(0, Number(totalAmount ?? 0) - Number(amountPaid ?? 0));
  const isOpen = order ? order.status !== 'CANCELLED' && order.status !== 'FULFILLED' : false;

  const inbox = getNavItem('/messages');
  const mayMessage = inbox ? mayOpenNavigation(inbox, getUserRole()) : false;

  function handleStatusChange(nextStatus: OrderStatus): void {
    if (!order) return;
    updateStatus.mutate({ orderId: order.id, data: { status: nextStatus } });
  }

  /**
   * Cancelling asks for a reason first.
   *
   * The API requires one, it ends up on the order, in the status history, and
   * in the message the customer receives, so "cancelled, no reason given" is not
   * something the server will accept. The button used to send the status with no
   * note at all, which came back 400 and was never rendered anywhere: the
   * spinner stopped, the optimistic update rolled back, and nothing happened.
   * There was no working way to cancel an order anywhere in the product.
   */
  function handleConfirmCancel(): void {
    if (!order) return;

    const reason = cancelReason.trim();
    if (reason.length === 0) {
      setCancelError('Please give a reason. The customer is told why.');
      return;
    }

    updateStatus.mutate(
      { orderId: order.id, data: { status: 'CANCELLED', note: reason } },
      {
        onSuccess: () => {
          setCancelOpen(false);
          setCancelReason('');
          setCancelError(null);
        },
        onError: (error: Error) => setCancelError(error.message),
      },
    );
  }

  function handleAssign(): void {
    if (!order || !assignStaffId) return;
    assignOrder.mutate(
      { orderId: order.id, data: { staffId: assignStaffId } },
      { onSuccess: () => setAssignStaffId('') },
    );
  }

  const when = order ? placedAt(order.createdAt) : null;
  const pay = order ? paymentChip(order) : null;
  const first = order?.items[0];
  const title = first ? `${first.description}${order.items.length > 1 ? ` +${order.items.length - 1}` : ''}` : order ? `Order #${order.referenceNumber}` : '';
  const name = order ? customerLabel(order.customer, 'Unknown customer') : '';

  return (
    <Sheet open={!!orderId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="em-page em-drawer" overlayClassName="!bg-[rgba(12,12,13,0.28)] !backdrop-blur-0">
        <div className="core">
          {isLoading && (
            <div className="scroll">
              <SheetTitle className="sr-only">Loading order</SheetTitle>
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-4 h-9 w-64" />
              <Skeleton className="mt-6 h-16 w-full" />
              <Skeleton className="mt-4 h-24 w-full" />
            </div>
          )}

          {!isLoading && !order && (
            <div className="empty">
              <div className="dh"><SheetTitle className="dt">Order not found</SheetTitle><SheetClose className="x" aria-label="Close"><Icon name="close" size={16} /></SheetClose></div>
              <p>This order may have been deleted, or it belongs to a different business.</p>
            </div>
          )}

          {!isLoading && order && when && pay && (
            <>
              <div className="scroll">
                <div className="dh">
                  <span className="mono">Order #{order.referenceNumber} · {when.time} {when.day}</span>
                  <SheetClose className="x" aria-label="Close"><Icon name="close" size={16} /></SheetClose>
                </div>
                <SheetTitle className="dt">{title}</SheetTitle>
                <div className="chips">
                  <OrderChip status={order.status} />
                  <Chip tone={pay.tone}>{pay.label}</Chip>
                  <Chip tone="proc">{order.isManual ? 'Entered by hand' : 'Taken by assistant'}</Chip>
                </div>

                <div className="cust">
                  <Avatar name={name} size={40} />
                  <div>
                    <b>{name}</b>
                    <small className="mono">
                      {formatPhone(order.customer.waNumber)}
                      {order.customer.totalOrders !== undefined && ` · ${ordinal(order.customer.totalOrders)} order`}
                    </small>
                  </div>
                  {mayMessage && <BtnLink to={`/messages?c=${order.customer.id}`} kind="line" sm icon="chat">Message</BtnLink>}
                </div>
                {(order.customer.outstandingBalance ?? 0) > 0 && (
                  <p className="owes">Owes {formatCurrency(order.customer.outstandingBalance ?? 0)} across all orders</p>
                )}

                {order.items.map((item) => (
                  <div key={item.id} className="li">
                    <span>
                      {/* An unmatched line could not be tied to a catalogue product, so its price is a guess. */}
                      {!item.matched && <span className="chk" title="Not matched to a product in your catalogue">CHECK</span>}
                      {item.description} × {item.quantity}
                    </span>
                    {item.unitPrice !== undefined && <span className="num">{formatCurrency(Number(item.unitPrice) * item.quantity)}</span>}
                  </div>
                ))}
                {totalAmount !== undefined && amountPaid !== undefined && (
                  <>
                    <div className="tot"><span>Total</span><b className="num">{formatCurrency(totalAmount)}</b></div>
                    <div className="li m"><span>Paid</span><span className="num">{formatCurrency(amountPaid)}</span></div>
                    <div className="li m"><span>{remaining === 0 ? 'Settled' : 'Still owed'}</span><span className="num">{formatCurrency(remaining)}</span></div>
                  </>
                )}

                <Section title="Timeline">
                  <Timeline order={order} next={action ? action.label : null} />
                </Section>

                <Section title="Assigned to">
                  <p className="note">{order.assignedTo ? order.assignedTo.name : 'Nobody yet'}</p>
                  <div className="assign">
                    <select aria-label="Assign this order to a staff member" value={assignStaffId} onChange={(e) => setAssignStaffId(e.target.value)}>
                      <option value="">Choose someone</option>
                      {staffList.filter((s) => s.active).map((s) => (
                        <option key={s.id} value={s.id}>{s.name}, {s.role.toLowerCase().replace('_', ' ')}</option>
                      ))}
                    </select>
                    <Btn kind="line" sm icon={null} onClick={handleAssign} disabled={!assignStaffId || assignOrder.isPending}>
                      {assignOrder.isPending ? 'Assigning…' : 'Assign'}
                    </Btn>
                  </div>
                </Section>

                {remaining > 0 && payoutStatus?.available && (
                  <Section title="Ask for payment">
                    {openLinks.length > 0 ? (
                      <>
                        <p className="note">A link for {formatCurrency(openLinks[0]!.amount)} is already with them.</p>
                        <p className="note break-all text-xs">{openLinks[0]!.url}</p>
                        <Btn kind="line" sm icon="send" className="mt-2" disabled={createLink.isPending}
                          onClick={() => createLink.mutate({ customerId: order.customer.id, orderId: order.id, amount: openLinks[0]!.amount, send: true })}>
                          Send it again
                        </Btn>
                      </>
                    ) : (
                      <>
                        <p className="note">
                          Sends them a link for {formatCurrency(remaining)}. They pay with momo or a card, and it lands in your books confirmed, with no screenshot to check.
                        </p>
                        <Btn kind="sig" sm icon="send" className="mt-2" disabled={!payoutStatus.connected || createLink.isPending}
                          onClick={() => createLink.mutate({ customerId: order.customer.id, orderId: order.id, amount: remaining, send: true })}>
                          Send payment link for {formatCurrency(remaining)}
                        </Btn>
                        {!payoutStatus.connected && <p className="note mt-2 text-xs">Add where you want to be paid in Settings → Payouts first.</p>}
                        {createLink.isError && <p role="alert" className="mt-2 text-xs text-danger">{createLink.error.message}</p>}
                      </>
                    )}
                  </Section>
                )}

                {paymentSlot && (
                  <ManualPaymentForm key={paymentSlot} slot={paymentSlot} orderId={order.id}
                    customerId={order.customer.id} remaining={remaining} />
                )}

                {(order.deliveryAddress || order.recipientName || order.contactPhone) && (
                  <Section title="Delivering to">
                    <dl>
                      {order.recipientName && <><dt>Name</dt><dd>{order.recipientName}</dd></>}
                      {order.deliveryAddress && <><dt>Address</dt><dd>{order.deliveryAddress}</dd></>}
                      {order.contactPhone && <><dt>Call</dt><dd className="mono">{formatPhone(order.contactPhone)}</dd></>}
                    </dl>
                  </Section>
                )}

                {/* Said plainly rather than shown as blanks: nobody asked, or the customer has not answered yet. */}
                {!order.deliveryCapturedAt && !order.deliveryAddress && order.status !== 'PENDING' && order.status !== 'CANCELLED' && (
                  <Section title="Delivering to">
                    <p className="note">
                      {order.deliveryAsks > 0 && order.status !== 'FULFILLED'
                        ? 'Flowdesk is still asking the customer for a name, address and number.'
                        : 'No name, address or number was recorded for this order.'}
                    </p>
                  </Section>
                )}

                {(order.status === 'PROCESSING' || order.status === 'DISPATCHED' || order.status === 'FULFILLED') && (
                  <Section title="Dispatch">
                    <DispatchPanel orderId={order.id} status={order.status} />
                  </Section>
                )}

                {isOwner() && <OrderInvoice orderId={order.id} status={order.status} />}
                {order.status === 'FULFILLED' && (isOwner() || isManager()) && <OrderReturns key={order.id} orderId={order.id} />}
              </div>

              {/* Pinned: the reason the drawer was opened is usually the first button in it. */}
              {(action || isOpen) && (
                <div className="dacts">
                  {action && (
                    <Btn kind="ink" full icon="check" disabled={updateStatus.isPending} onClick={() => handleStatusChange(action.next)}>
                      {updateStatus.isPending ? 'Saving…' : action.label}
                    </Btn>
                  )}
                  {isOpen && (
                    <Btn kind="line" icon={null} disabled={updateStatus.isPending}
                      onClick={() => { setCancelError(null); setCancelOpen(true); }}>
                      Cancel order
                    </Btn>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>

      <Dialog
        open={cancelOpen}
        onOpenChange={(next) => {
          setCancelOpen(next);
          if (!next) setCancelError(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel {order?.referenceNumber}?</DialogTitle>
            <DialogDescription>
              {order?.customer.name ?? 'The customer'} will be sent a WhatsApp message telling them
              the order is cancelled, and the reason you give here.
            </DialogDescription>
          </DialogHeader>

          <DialogBody>
            <TextAreaField
              label="Reason"
              rows={3}
              value={cancelReason}
              placeholder="Out of stock, customer changed their mind…"
              onChange={(event) => {
                setCancelReason(event.target.value);
                if (cancelError) setCancelError(null);
              }}
              {...(cancelError ? { error: cancelError } : {})}
            />
          </DialogBody>

          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setCancelOpen(false)}
              disabled={updateStatus.isPending}
            >
              Keep the order
            </Button>
            <Button
              className="text-danger"
              onClick={handleConfirmCancel}
              isLoading={updateStatus.isPending}
            >
              Cancel the order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
