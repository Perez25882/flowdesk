import { useState } from 'react';
import { Btn } from '@/components/ember/kit';
import { Panel, PanelHead } from '@/components/ui/Panel';
import { formatCurrency } from '@/lib/utils';
import { quote, useCreateJob, useJobTypes, type Job } from '@/hooks/useJobs';

const toDateInput = (date: Date | null) => (date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` : '');

/**
 * Taking an item in at the counter: who left it, what it is, which price and
 * how fast. The price and ready date fill in from the price list and can be changed.
 */
export default function NewJobForm({ onDone }: { onDone: (job: Job) => void }): React.JSX.Element {
  const { data: types } = useJobTypes();
  const create = useCreateJob();
  const [f, setF] = useState({ phone: '', name: '', typeId: '', option: '', turnaround: '', description: '', price: '', date: '', notes: '' });
  const type = types?.find((t) => t.id === f.typeId);
  const suggested = quote(type, f.option, f.turnaround);
  const set = (patch: Partial<typeof f>) => setF((prev) => ({ ...prev, ...patch }));

  function submit(event: React.FormEvent): void {
    event.preventDefault();
    const date = f.date || toDateInput(suggested.promisedAt);
    create.mutate({
      customerPhone: f.phone, ...(f.name.trim() ? { customerName: f.name.trim() } : {}),
      jobTypeId: f.typeId || null, optionLabel: f.option || null, turnaroundLabel: f.turnaround || null,
      description: f.description.trim() || [type?.name, f.option].filter(Boolean).join(', '),
      price: f.price ? Number(f.price) : suggested.price,
      // Noon local, so the day does not shift across time zones.
      promisedAt: date ? new Date(`${date}T12:00:00`).toISOString() : null,
      notes: f.notes.trim() || null,
    }, { onSuccess: onDone });
  }

  return (
    <Panel>
      <PanelHead title="Take in an item" />
      <form className="jb-form" onSubmit={submit}>
        <div className="two">
          <label>Customer's WhatsApp number <input className="fd-input fd-input-compact" required inputMode="tel" placeholder="024 400 0111"
            value={f.phone} onChange={(e) => set({ phone: e.target.value })} /></label>
          <label>Their name <input className="fd-input fd-input-compact" placeholder="Ama" value={f.name} onChange={(e) => set({ name: e.target.value })} /></label>
        </div>
        {types && types.length > 0 && (
          <div className="three">
            <label>Kind of work
              <select className="fd-input fd-input-compact" value={f.typeId} onChange={(e) => set({ typeId: e.target.value, option: '', turnaround: '' })}>
                <option value="">Other</option>
                {types.filter((t) => t.active).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
            {type && type.options.length > 0 && <label>Option
              <select className="fd-input fd-input-compact" value={f.option} onChange={(e) => set({ option: e.target.value })}>
                <option value="">Choose</option>
                {type.options.map((o) => <option key={o.label} value={o.label}>{o.label}, {formatCurrency(o.price)}</option>)}
              </select>
            </label>}
            {type && type.turnarounds.length > 0 && <label>Ready
              <select className="fd-input fd-input-compact" value={f.turnaround} onChange={(e) => set({ turnaround: e.target.value })}>
                <option value="">Choose</option>
                {type.turnarounds.map((t) => <option key={t.label} value={t.label}>{t.label}, {t.days} day{t.days === 1 ? '' : 's'}{t.fee ? ` (+${formatCurrency(t.fee)})` : ''}</option>)}
              </select>
            </label>}
          </div>
        )}
        <label>What did they leave? <input className="fd-input fd-input-compact" required={!type} placeholder="Bone straight wig, 20 inch, black"
          value={f.description} onChange={(e) => set({ description: e.target.value })} /></label>
        <div className="two">
          <label>Price, in cedis <input className="fd-input fd-input-compact" type="number" min={0} step={0.01} inputMode="decimal"
            placeholder={suggested.price !== null ? String(suggested.price) : 'Price later'} value={f.price} onChange={(e) => set({ price: e.target.value })} /></label>
          <label>Ready by <input className="fd-input fd-input-compact" type="date" value={f.date || toDateInput(suggested.promisedAt)}
            onChange={(e) => set({ date: e.target.value })} /></label>
        </div>
        <label>Notes for the team <input className="fd-input fd-input-compact" placeholder="Customer wants it curly" value={f.notes}
          onChange={(e) => set({ notes: e.target.value })} /></label>
        {create.isError && <p role="alert" className="text-sm text-danger">{create.error.message}</p>}
        <div className="acts">
          <Btn kind="ink" sm icon={null} type="submit" disabled={create.isPending}>{create.isPending ? 'Saving…' : 'Save and give a code'}</Btn>
        </div>
      </form>
    </Panel>
  );
}
