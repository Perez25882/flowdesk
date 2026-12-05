import { Badge, type BadgeTone } from '@/components/ui/Badge';
import type { WhatsAppStatus } from '@/hooks/useWhatsApp';

const LABELS: Record<string, string> = {
  flowdesk_order_pending: 'Order received',
  flowdesk_order_confirmed: 'Order confirmed',
  flowdesk_order_processing: 'Order being prepared',
  flowdesk_order_dispatched: 'Order on its way',
  flowdesk_order_fulfilled: 'Order completed',
  flowdesk_order_cancelled: 'Order cancelled',
  flowdesk_payment_received: 'Payment received',
  flowdesk_job_ready: 'Item ready to collect',
  flowdesk_owner_new_order: 'New order alert to you',
  flowdesk_owner_low_stock: 'Low stock alert to you',
  flowdesk_owner_payment: 'Payment alert to you',
};

const STATES: Record<string, [string, BadgeTone]> = {
  APPROVED: ['Approved', 'success'],
  PENDING: ['Waiting for Meta', 'info'],
  IN_APPEAL: ['Waiting for Meta', 'info'],
  REJECTED: ['Rejected', 'danger'],
  PAUSED: ['Paused by Meta', 'warning'],
  DISABLED: ['Turned off by Meta', 'danger'],
  NOT_CREATED: ['Not accepted by Meta', 'danger'],
};

/**
 * The message templates Flowdesk put on the shop's WhatsApp account. Meta has
 * to approve each one before Flowdesk can message a customer who has been
 * quiet for a day; inside that day, ordinary messages need none of this.
 */
export default function MessageTemplates({ templates }: { templates: WhatsAppStatus['templates'] }): React.JSX.Element {
  if (!templates) {
    return (
      <p className="max-w-prose text-sm text-text-secondary">
        Flowdesk is sending your message templates to Meta for approval. This page shows how they did within a few minutes.
      </p>
    );
  }
  const approved = templates.filter((t) => t.status === 'APPROVED').length;
  return (
    <div className="flex flex-col gap-2">
      <p className="max-w-prose text-sm text-text-secondary">
        Message templates: <span className="font-medium text-text-primary">{approved} of {templates.length} approved</span>.
        Meta must approve these before Flowdesk can update a customer who has not messaged in 24 hours.
        Flowdesk submits them and checks again every few hours.
      </p>
      <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
        {templates.map((template) => {
          const [label, tone] = STATES[template.status] ?? ['Not checked yet', 'neutral'];
          return (
            <li key={template.name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 text-sm">
              <span className="text-text-primary">{LABELS[template.name] ?? template.name}</span>
              <Badge tone={tone}>{label}</Badge>
              {template.reason && <span className="w-full text-xs text-text-muted">{template.reason}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
