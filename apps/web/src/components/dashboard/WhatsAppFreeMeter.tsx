import { useBillingState } from '@/hooks/useBilling';
import { META_FREE_REPLIES } from '@/config/plans';

const META_BILLING_URL = 'https://business.facebook.com/billing_hub';

/**
 * How much of WhatsApp's free monthly allowance the shop has used.
 *
 * Meta bills past 1,000 to the shop's own WhatsApp account and stops delivering
 * replies when that account has no card, so the owner sees it coming here
 * rather than when the assistant goes quiet. The wording comes from the API's
 * `whatsapp` usage warning once it fires.
 */
export default function WhatsAppFreeMeter(): React.JSX.Element | null {
  const billing = useBillingState();
  if (!billing.data) return null;

  const sent = billing.data.usage.conversations.used;
  const warning = billing.data.warnings.find((w) => w.resource === 'whatsapp');
  const shown = Math.min(sent, META_FREE_REPLIES);

  return (
    <section className={warning ? `wa-meter ${warning.level}` : 'wa-meter'} aria-labelledby="wa-meter-title">
      <div className="top">
        <span className="mono" id="wa-meter-title">WHATSAPP THIS MONTH</span>
        <b className="num">{sent.toLocaleString('en-GH')} of {META_FREE_REPLIES.toLocaleString('en-GH')} free</b>
      </div>
      <div className="bar" role="progressbar" aria-labelledby="wa-meter-title" aria-valuemin={0} aria-valuemax={META_FREE_REPLIES} aria-valuenow={shown}>
        <i style={{ width: `${(shown / META_FREE_REPLIES) * 100}%` }} />
      </div>
      <p>
        {warning?.message ?? 'WhatsApp gives your number 1,000 free messages a month. After that, Meta charges a small fee per message to the card on your WhatsApp account.'}{' '}
        <a href={META_BILLING_URL} target="_blank" rel="noreferrer">Meta billing</a>
      </p>
    </section>
  );
}
