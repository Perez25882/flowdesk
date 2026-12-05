import { useMutation, useQueryClient } from '@tanstack/react-query';
import { OFFERINGS, OFFERING_LABELS, resolveOfferings, type Offering } from '@flowdesk/shared';
import { apiFetch } from '@/lib/api';
import { useBusiness } from '@/hooks/useBusiness';
import { useOnboarding } from '@/hooks/useOnboarding';
import { Panel, PanelHead } from '@/components/ui/Panel';

/**
 * What the business offers, as blocks it can combine. Adding one later is how a
 * shop that sells starts taking bookings without starting setup again.
 */
export default function OfferingsSettings(): React.JSX.Element | null {
  const { data: business } = useBusiness();
  const { data: onboarding } = useOnboarding();
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (offerings: Offering[]) => apiFetch('/onboarding/offerings', { method: 'PUT', body: { offerings } }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['business'] });
      void client.invalidateQueries({ queryKey: ['onboarding'] });
    },
  });
  if (!business) return null;

  const current = resolveOfferings({ offerings: business.offerings, profile: onboarding?.profile ?? business.workflowSettings?.profile,
    bookingsEnabled: business.bookingsEnabled, serviceEnabled: business.serviceSettings?.enabled });
  const shown = save.isPending && save.variables ? save.variables : current;

  return (
    <Panel>
      <PanelHead title="What you offer" meta={`${shown.length} of ${OFFERINGS.length}`} />
      <fieldset className="grid gap-3 p-4 sm:grid-cols-2" disabled={save.isPending}>
        <legend className="sr-only">What you offer. Pick all that apply</legend>
        {OFFERINGS.map((block) => {
          const on = shown.includes(block);
          const only = on && shown.length === 1;
          return (
            <label key={block} className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={on}
                disabled={only}
                onChange={() => save.mutate(OFFERINGS.filter((o) => (o === block ? !on : shown.includes(o))))}
                className="mt-0.5 h-4 w-4 rounded border-border text-primary focus-visible:ring-2 focus-visible:ring-primary"
              />
              <span className="min-w-0">
                <span className="block text-sm font-medium text-text-primary">{OFFERING_LABELS[block].label}</span>
                <span className="mt-0.5 block text-xs text-text-muted">
                  {OFFERING_LABELS[block].examples}{only ? '. Keep at least one.' : ''}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>
      {save.isError && <p role="alert" className="px-4 pb-4 text-sm text-danger">{save.error.message}</p>}
    </Panel>
  );
}
