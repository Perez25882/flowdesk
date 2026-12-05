import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Btn } from '@/components/ember/kit';
import { isOwner } from '@/hooks/useAuth';
import { Panel, PanelHead } from '@/components/ui/Panel';
import { formatCurrency } from '@/lib/utils';
import { useDeleteJobType, useJobTypes, useSaveJobType, type JobType } from '@/hooks/useJobs';

type Row = Record<string, string>;
const BLANK = { name: '', aliases: '', options: [{ label: '', price: '' }] as Row[], turnarounds: [{ label: 'Standard', days: '5', fee: '' }] as Row[] };

function toForm(type: JobType): typeof BLANK {
  return {
    name: type.name,
    aliases: type.aliases.join(', '),
    options: type.options.map((o) => ({ label: o.label, price: String(o.price) })),
    turnarounds: type.turnarounds.map((t) => ({ label: t.label, days: String(t.days), fee: t.fee ? String(t.fee) : '' })),
  };
}

/**
 * What each kind of drop-off costs and how fast it can be ready. The assistant
 * quotes from this list and nothing else, so a customer asking "how much to
 * revamp my wig?" gets the owner's own prices.
 */
export default function PriceListEditor(): React.JSX.Element {
  const { data: types, isLoading } = useJobTypes();
  const save = useSaveJobType();
  const remove = useDeleteJobType();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState(BLANK);

  const open = (type?: JobType) => { setForm(type ? toForm(type) : BLANK); setEditing(type?.id ?? 'new'); };
  const rows = (key: 'options' | 'turnarounds', index: number, patch: Row) =>
    setForm({ ...form, [key]: form[key].map((row, i) => (i === index ? { ...row, ...patch } : row)) });

  function submit(event: React.FormEvent): void {
    event.preventDefault();
    const data = {
      name: form.name.trim(),
      aliases: form.aliases.split(',').map((a) => a.trim()).filter(Boolean),
      options: form.options.filter((o) => o.label?.trim()).map((o) => ({ label: o.label!.trim(), price: Number(o.price) || 0 })),
      turnarounds: form.turnarounds.filter((t) => t.label?.trim()).map((t) => ({ label: t.label!.trim(), days: Number(t.days) || 0, fee: Number(t.fee) || 0 })),
    };
    save.mutate({ ...(editing && editing !== 'new' ? { id: editing } : {}), data }, { onSuccess: () => setEditing(null) });
  }

  return (
    <div className="flex flex-col gap-4">
      {editing ? (
        <Panel>
          <PanelHead title={editing === 'new' ? 'New kind of drop-off' : 'Edit price list'} />
          <form className="jb-form" onSubmit={submit}>
            <label>Name <input className="fd-input fd-input-compact" required value={form.name} placeholder="Wig revamp"
              onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <label>Other names customers use <input className="fd-input fd-input-compact" value={form.aliases} placeholder="wig wash, revamping"
              onChange={(e) => setForm({ ...form, aliases: e.target.value })} /></label>

            <fieldset>
              <legend>Price options</legend>
              {form.options.map((row, i) => (
                <div className="row" key={i}>
                  <input className="fd-input fd-input-compact" aria-label="Option name" placeholder="Wash and style" value={row.label}
                    onChange={(e) => rows('options', i, { label: e.target.value })} />
                  <input className="fd-input fd-input-compact num" aria-label="Price in cedis" type="number" min={0} step={0.01} inputMode="decimal"
                    placeholder="GHS" value={row.price} onChange={(e) => rows('options', i, { price: e.target.value })} />
                  <button type="button" className="x" aria-label="Remove option" onClick={() => setForm({ ...form, options: form.options.filter((_, j) => j !== i) })}>×</button>
                </div>
              ))}
              <button type="button" className="add" onClick={() => setForm({ ...form, options: [...form.options, { label: '', price: '' }] })}>Add an option</button>
            </fieldset>

            <fieldset>
              <legend>How fast it can be ready</legend>
              {form.turnarounds.map((row, i) => (
                <div className="row" key={i}>
                  <input className="fd-input fd-input-compact" aria-label="Turnaround name" placeholder="Express" value={row.label}
                    onChange={(e) => rows('turnarounds', i, { label: e.target.value })} />
                  <input className="fd-input fd-input-compact num" aria-label="Days" type="number" min={0} max={365} inputMode="numeric"
                    placeholder="Days" value={row.days} onChange={(e) => rows('turnarounds', i, { days: e.target.value })} />
                  <input className="fd-input fd-input-compact num" aria-label="Extra fee in cedis" type="number" min={0} step={0.01} inputMode="decimal"
                    placeholder="+ GHS" value={row.fee} onChange={(e) => rows('turnarounds', i, { fee: e.target.value })} />
                  <button type="button" className="x" aria-label="Remove turnaround" onClick={() => setForm({ ...form, turnarounds: form.turnarounds.filter((_, j) => j !== i) })}>×</button>
                </div>
              ))}
              <button type="button" className="add" onClick={() => setForm({ ...form, turnarounds: [...form.turnarounds, { label: '', days: '', fee: '' }] })}>Add a turnaround</button>
            </fieldset>

            {save.isError && <p role="alert" className="text-sm text-danger">{save.error.message}</p>}
            <div className="acts">
              <Btn kind="line" sm icon={null} type="button" onClick={() => setEditing(null)}>Cancel</Btn>
              <Btn kind="ink" sm icon={null} type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save price list'}</Btn>
            </div>
          </form>
        </Panel>
      ) : (
        <div><Btn kind="ink" sm icon="plus" onClick={() => open()}>Add a kind of drop-off</Btn></div>
      )}

      {isLoading && <p className="text-sm text-text-muted" role="status">Loading price list…</p>}
      {types?.length === 0 && !editing && (
        <p className="jb-empty">
          Add what people leave with you, like a wig revamp, with its prices. The assistant then quotes them on WhatsApp.
          {isOwner() && <> Or <Link to="/setup" className="underline">describe your business</Link> and Flowdesk drafts the list for you to check.</>}
        </p>
      )}
      <div className="jb-types">
        {types?.map((type) => (
          <article key={type.id} className="jb-type">
            <header>
              <b>{type.name}</b>
              <span className="acts">
                <button type="button" onClick={() => open(type)}>Edit</button>
                <button type="button" onClick={() => { if (window.confirm(`Remove ${type.name}? Items already taken in keep their price.`)) remove.mutate(type.id); }}>Remove</button>
              </span>
            </header>
            <ul>{type.options.map((o) => <li key={o.label}>{o.label}<span>{formatCurrency(o.price)}</span></li>)}</ul>
            {type.turnarounds.length > 0 && (
              <p>{type.turnarounds.map((t) => `${t.label}: ${t.days} day${t.days === 1 ? '' : 's'}${t.fee ? ` (+${formatCurrency(t.fee)})` : ''}`).join(' · ')}</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
