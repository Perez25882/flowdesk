import { useState } from 'react';
import { PAYMENT_CONFIDENCE_LABELS } from '@flowdesk/shared';
import {
  usePayments,
  useAttestPayment,
  useVoidPayment,
  useRevenueStats,
  usePaymentLinks,
  usePayoutStatus,
  usePaymentScreenshot,
  type Payment,
} from '@/hooks/usePayments';
import { useTabParam } from '@/hooks/useTabParam';
import { can } from '@/hooks/useAuth';
import { Avatar, Btn, Chip, Icon, type ChipTone } from '@/components/ember/kit';
import { CommerceInvoices } from '@/components/shared/CommerceInvoices';
import { ago } from '@/components/messages/ConversationList';
import { placedAt } from '@/lib/order-display';
import { formatCurrency, customerLabel } from '@/lib/utils';
import '@/styles/ember/payments.css';

type PaymentTab = 'all' | 'review' | 'invoices';
const PAYMENT_TABS = ['all', 'review', 'invoices'] as const;

/** Label, mark text, mark colours and legend colour for each rail. */
const METHOD: Record<string, { label: string; mark: string; bg: string; fg: string }> = {
  MOMO_MTN: { label: 'MTN MoMo', mark: 'MTN', bg: '#FFCC00', fg: '#0C0C0D' },
  MOMO_VODAFONE: { label: 'Telecel Cash', mark: 'TC', bg: '#E4002B', fg: '#fff' },
  MOMO_AIRTELTIGO: { label: 'AirtelTigo Money', mark: 'AT', bg: '#1F4E8C', fg: '#fff' },
  CASH: { label: 'Cash', mark: 'CASH', bg: '#E5F3EA', fg: '#16703A' },
  BANK_TRANSFER: { label: 'Bank transfer', mark: 'BANK', bg: '#0C0C0D', fg: '#fff' },
  OTHER: { label: 'Other', mark: '•••', bg: '#fff', fg: '#0C0C0D' },
};
const method = (code: string) => METHOD[code] ?? { label: code, mark: '•••', bg: '#fff', fg: '#0C0C0D' };

function status(payment: Payment): [ChipTone, string] {
  const refund = payment.direction === 'OUT';
  if (payment.voidedAt) return ['canc', 'Voided'];
  if (payment.confidence === 'CLAIMED') return ['pend', refund ? 'Refund claimed' : 'Needs checking'];
  return refund ? ['proc', 'Refund'] : ['done', 'Paid'];
}

function Money({ value }: { value: number }): React.JSX.Element {
  const [whole, cents] = formatCurrency(value).replace(/^GHS\s*/, '').split('.');
  return <div className="big num"><sup>GHS</sup>{whole}<span className="cents">.{cents}</span></div>;
}

/**
 * Payments, as the approved mock: what came in this week and on which rails,
 * what customers still owe on links, the screenshot waiting to be checked,
 * then every payment. Confirming and voiding work as before; voiding still
 * asks first and asks why.
 */
export default function PaymentsPage(): React.JSX.Element {
  const [tab, setTab] = useTabParam<PaymentTab>('view', PAYMENT_TABS, 'all');
  const review = usePayments(false, true);
  const payout = usePayoutStatus();
  const reviewCount = review.data?.length ?? 0;

  const tabs = (
    <div className="em-seg" role="tablist" aria-label="Payment workspace">
      {([['all', 'All payments'], ['review', 'Needs checking'], ['invoices', 'Invoices']] as const).map(([value, label]) => (
        <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}>
          {label}{value === 'review' && reviewCount > 0 && <em className="hot">{reviewCount}</em>}
        </button>
      ))}
    </div>
  );

  return (
    <div className="em-page em-pay">
      <div className="em-top">
        <h1>Payments</h1>
        {payout.data?.available && <span className="cnt mono">PAYSTACK · {payout.data.connected ? 'CONNECTED' : 'NOT CONNECTED'}</span>}
      </div>
      {tab === 'invoices' ? (
        <div className="shellc tbl"><div className="card"><div className="th2">{tabs}</div><CommerceInvoices /></div></div>
      ) : (
        <>
          <Summary first={review.data?.[0]} count={reviewCount} payout={payout.data} />
          <Ledger tab={tab} tabs={tabs} />
        </>
      )}
    </div>
  );
}

function Summary({ first, count, payout }: {
  first: Payment | undefined; count: number; payout: ReturnType<typeof usePayoutStatus>['data'];
}): React.JSX.Element {
  const stats = useRevenueStats(can('revenue.read'));
  const links = usePaymentLinks({ status: 'PENDING' });
  const attest = useAttestPayment();
  const owed = (links.data ?? []).reduce((sum, link) => sum + Number(link.amount), 0);
  const oldest = links.data?.reduce<string | null>((min, link) => (!min || link.createdAt < min ? link.createdAt : min), null);
  const rails = Object.entries(stats.data?.byMethod ?? {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const railTotal = rails.reduce((sum, [, v]) => sum + v, 0);
  const shot = usePaymentScreenshot(first?.screenshotUrl ?? null);

  return (
    <div className="kp">
      {stats.data && (
        <section className="card dk">
          <div className="g" />
          <div className="hd">Received this week
            {payout?.connected && payout.bankName && <Chip tone="dark">Paid out to {payout.bankName} {payout.accountNumber}</Chip>}
          </div>
          <Money value={stats.data.thisWeek} />
          {railTotal > 0 && (
            <>
              <div className="split" aria-hidden="true">
                {rails.map(([code, v]) => <i key={code} style={{ flex: v, background: method(code).bg }} />)}
              </div>
              <div className="lg">
                {rails.map(([code, v]) => (
                  <span key={code}><i style={{ background: method(code).bg }} />{method(code).label} {Math.round((v / railTotal) * 100)}%</span>
                ))}
                <span>all time</span>
              </div>
            </>
          )}
        </section>
      )}

      <section className="card">
        <div className="hd">Waiting on customers</div>
        <Money value={owed} />
        <p className="mu" style={{ marginTop: 12, fontSize: 13.5 }}>
          {links.isError ? 'Payment links could not load.'
            : (links.data?.length ?? 0) === 0 ? 'No payment links waiting.'
              : `${links.data!.length} payment link${links.data!.length === 1 ? '' : 's'} sent${oldest ? `, oldest ${ago(oldest)} ago` : ''}`}
        </p>
      </section>

      <section className="card">
        <div className="hd">Needs checking {count > 0 && <Chip tone="pend">{count}</Chip>}</div>
        {!first ? <p className="mu" style={{ fontSize: 13.5 }}>Everything is matched and confirmed.</p> : (
          <div className="chk">
            <div className="shot">{shot.src ? <img src={shot.src} alt={`Screenshot from ${customerLabel(first.customer)}`} />
              : <><i className="y" /><i /><i style={{ width: '70%' }} /><i /><i style={{ width: '40%' }} /></>}</div>
            <div>
              <b>{customerLabel(first.customer)} sent a screenshot</b>
              <p className="mu" style={{ fontSize: 13, margin: '3px 0 12px' }}>
                Says {formatCurrency(first.amount)} by {method(first.method).label}. Not confirmed yet.
              </p>
              {can('payments.verify') && (
                <div className="acts">
                  <Btn kind="ink" sm icon="check" disabled={attest.isPending} onClick={() => attest.mutate(first.id)}>Confirm</Btn>
                </div>
              )}
              {attest.isError && <p role="alert" className="neg" style={{ fontSize: 12.5, marginTop: 8 }}>{attest.error.message}</p>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function Ledger({ tab, tabs }: { tab: 'all' | 'review'; tabs: React.ReactNode }): React.JSX.Element {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  // The confirmation replaces the focused void button, so focus is placed on Keep and returned on cancel.
  const [returnFocusId, setReturnFocusId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const list = usePayments(tab === 'review' ? false : undefined, tab === 'review' ? true : undefined);
  const attest = useAttestPayment();
  const voidPayment = useVoidPayment();
  const needle = search.trim().toLowerCase();
  const rows = list.data?.filter((p) => !needle || [customerLabel(p.customer), p.customer.waNumber, p.reference ?? '', p.orderId ?? '']
    .some((field) => field.toLowerCase().includes(needle)));

  return (
    <div className="shellc tbl">
      <div className="card">
        <div className="th2">
          {tabs}
          <label className="em-search">
            <Icon name="search" size={17} />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or reference" aria-label="Search payments" />
          </label>
        </div>
        {list.isPending && <p className="msg" role="status">Loading payments…</p>}
        {list.isError && <p className="msg" role="alert">Payments could not load. <button type="button" className="underline" onClick={() => void list.refetch()}>Try again</button></p>}
        {rows && rows.length === 0 && (
          <p className="msg"><b>{needle ? 'No matches' : tab === 'review' ? 'Nothing to check' : 'No payments yet'}</b>
            {needle ? 'Try part of a name or a reference.' : tab === 'review' ? 'Everything is matched and confirmed.' : 'Payments appear as you record them against orders.'}</p>
        )}
        {rows && rows.length > 0 && (
          <div className="scroll">
            <table>
              <thead><tr><th>Customer</th><th className="hide-sm">Method</th><th className="hide-md">Reference</th><th>Status</th><th className="r">Amount</th><th className="r hide-sm">Time</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((payment) => {
                  const refund = payment.direction === 'OUT';
                  const m = method(payment.method);
                  const [tone, label] = status(payment);
                  const when = placedAt(payment.createdAt);
                  const who = customerLabel(payment.customer);
                  return (
                    <tr key={payment.id}>
                      <td><div className="who"><Avatar name={who} size={30} /><b>{who}</b></div></td>
                      <td className="hide-sm"><div className="mth"><span className="mk" style={{ background: m.bg, color: m.fg }}>{m.mark}</span>{m.label}</div></td>
                      <td className="mono ref hide-md">{payment.reference ?? '—'}</td>
                      <td><span title={PAYMENT_CONFIDENCE_LABELS[payment.confidence]}><Chip tone={tone}>{label}</Chip></span></td>
                      <td className={`r num${refund ? ' neg' : ''}`}><b>{refund ? '−' : ''}{formatCurrency(payment.amount)}</b></td>
                      <td className="r mono t hide-sm">{when.day === 'Today' ? when.time : when.day}</td>
                      <td>
                        <div className="row-acts">
                          {confirmingId === payment.id ? (
                            <>
                              <span className="q">Void this?</span>
                              <Btn kind="line" sm icon={null} onClick={() => {
                                // The reason is still collected with window.prompt, as before.
                                const reason = window.prompt('Why is this payment being voided?');
                                setConfirmingId(null);
                                const trimmed = reason?.trim();
                                if (trimmed) voidPayment.mutate({ id: payment.id, reason: trimmed });
                              }}>Void</Btn>
                              <Btn kind="line" sm icon={null} autoFocus onClick={() => { setConfirmingId(null); setReturnFocusId(payment.id); }}>Keep</Btn>
                            </>
                          ) : (
                            <>
                              {can('payments.verify') && payment.confidence === 'CLAIMED' && payment.voidedAt === null && (
                                <Btn kind="ink" sm icon="check" disabled={attest.isPending} onClick={() => attest.mutate(payment.id)}
                                  aria-label={refund ? `Confirm the ${formatCurrency(payment.amount)} refund to ${who} was sent` : `Confirm ${formatCurrency(payment.amount)} from ${who} landed`}>
                                  Confirm
                                </Btn>
                              )}
                              {can('payments.void') && payment.voidedAt === null && (
                                <button type="button" className="x" autoFocus={returnFocusId === payment.id} onFocus={() => setReturnFocusId(null)}
                                  onClick={() => setConfirmingId(payment.id)}
                                  aria-label={refund ? `Void the ${formatCurrency(payment.amount)} refund to ${who}` : `Void the ${formatCurrency(payment.amount)} payment from ${who}`}>
                                  <Icon name="close" size={15} />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {(attest.isError || voidPayment.isError) && <p role="alert" className="msg neg">{(attest.error ?? voidPayment.error)?.message}</p>}
      </div>
    </div>
  );
}
