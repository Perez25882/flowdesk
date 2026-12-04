import { useBillingState, useCheckout, type BillablePlan, type BillingLimit } from '@/hooks/useBilling';
import { BILLABLE_PLAN_CODES, CONVERSATION_UNIT_NOTE, PLANS, WHATSAPP_FEES_NOTE, getPlan, limit } from '@/config/plans';
import type { Business } from '@/hooks/useBusiness';
import { Chip } from '@/components/ember/kit';

const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function Use({ label, use }: { label: string; use: BillingLimit }): React.JSX.Element {
  const share = use.limit ? Math.min(100, (use.used / use.limit) * 100) : 100;
  return (
    <div className="u">
      <div className="ur"><span>{label}</span><b className="num">{use.used.toLocaleString('en-GB')}<span> / {limit(use.limit)}</span></b></div>
      <div className="meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={use.limit ?? use.used} aria-valuenow={use.used}>
        <i className={use.limit === null ? 'open' : undefined} style={{ width: `${share}%` }} />
      </div>
    </div>
  );
}

/**
 * Plan and billing, as the approved mock: the plan you are on with what it has
 * used this month, and the plans you can move to. Checkout leaves for Paystack
 * and comes back to `?billing=return` or `?billing=cancelled`.
 */
export default function PlanBilling({ business, returned, cancelled }: {
  business: Business; returned: boolean; cancelled: boolean;
}): React.JSX.Element {
  const checkout = useCheckout();
  const { data: billing } = useBillingState();
  const plan = getPlan(business.plan);
  const trialDaysLeft = business.trialEndsAt
    ? Math.max(0, Math.ceil((new Date(business.trialEndsAt).getTime() - Date.now()) / 86_400_000))
    : null;
  const change = billing?.scheduledChange;
  const badge = trialDaysLeft !== null ? `${trialDaysLeft} day${trialDaysLeft === 1 ? '' : 's'} left in your trial`
    : change ? `Changes ${shortDate(change.effectiveAt)}`
      : billing?.usage.periodEndsAt ? `Resets ${shortDate(billing.usage.periodEndsAt)}` : null;

  function choose(code: BillablePlan): void {
    checkout.mutate(code, { onSuccess: (data) => { window.location.href = data.authorizationUrl; } });
  }

  return (
    <div className="em-plan">
      {returned && <p role="status" className="banner ok">Payment received. Your new plan may take a few seconds to show here.</p>}
      {cancelled && <p role="status" className="banner">Checkout was cancelled. Nothing was charged.</p>}
      <div className="pl">
        <section className="card cur">
          <div className="g" />
          <div className="rel">
            <div className="hd">Your plan {badge && <Chip tone="dark">{badge}</Chip>}</div>
            <h2>{billing?.planLabel ?? plan.name}</h2>
            <div className="p"><b className="num">{plan.price}</b> {plan.period.replace(/^per /, 'a ')}</div>
            {billing ? (
              <>
                <Use label="Conversations" use={billing.usage.conversations} />
                <Use label="Staff seats" use={billing.usage.staff} />
                <Use label="Orders" use={billing.usage.orders} />
              </>
            ) : (
              <Use label="Conversations" use={{ used: business.monthlyConvoCount, limit: plan.conversationsPerMonth, remaining: null, nearLimit: false, overLimit: false }} />
            )}
          </div>
        </section>

        <section className="card">
          <div className="h3">Change plan</div>
          <p className="mu lead">Checkout opens Paystack, for Mobile Money or card.</p>
          {BILLABLE_PLAN_CODES.map((code) => {
            const details = PLANS[code];
            const current = business.plan === code;
            const busy = checkout.isPending && checkout.variables === code;
            return (
              <button key={code} type="button" className="opt" aria-current={current} disabled={current || checkout.isPending}
                onClick={() => choose(code)}>
                <div>
                  <b>{details.name}</b>
                  <small>{limit(details.conversationsPerMonth)} conversations · {limit(details.staffSeats)} seat{details.staffSeats === 1 ? '' : 's'}{details.features.namedSupport ? ' · named support' : ''}</small>
                </div>
                <span className="pr num">{current ? <Chip tone="proc">Current</Chip> : busy ? 'Opening…' : details.price}</span>
              </button>
            );
          })}
          {checkout.isError && <p role="alert" className="err">{checkout.error.message}</p>}
          <p className="note">{CONVERSATION_UNIT_NOTE}</p>
          <p className="note">{WHATSAPP_FEES_NOTE}</p>
        </section>
      </div>
    </div>
  );
}
