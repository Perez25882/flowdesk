import { useState } from 'react';
import { Btn, Chip } from '@/components/ember/kit';
import { formatCurrency } from '@/lib/utils';
import { dueLabel, useJobs, useJobTypes, useMoveJob, type Job, type JobStatus, type ReadyNotice } from '@/hooks/useJobs';
import NewJobForm from '@/components/jobs/NewJobForm';
import PriceListEditor from '@/components/jobs/PriceListEditor';
import '@/styles/ember/jobs.css';

type View = 'board' | 'prices' | 'done';
const COLUMNS: { status: JobStatus; title: string }[] = [
  { status: 'RECEIVED', title: 'Received' },
  { status: 'IN_PROGRESS', title: 'Working on it' },
  { status: 'READY', title: 'Ready to collect' },
];
const NEXT: Partial<Record<JobStatus, { to: JobStatus; label: string }>> = {
  RECEIVED: { to: 'IN_PROGRESS', label: 'Start' },
  IN_PROGRESS: { to: 'READY', label: 'Mark ready' },
  READY: { to: 'COLLECTED', label: 'Collected' },
};
const NOT_SENT: Record<string, string> = {
  blacklisted: 'you muted this customer',
  template_disabled: 'the Item Ready reply is switched off in Settings',
  owner_replying: 'you are chatting with them yourself',
  outside_service_window: 'WhatsApp only allows an approved template after 24 hours of silence',
  plan_allowance_exhausted: "this month's messages are used up",
  shop_paused: 'your shop is paused',
  whatsapp_not_connected: 'WhatsApp is not connected yet',
};

function noticeText(job: Job, notice: ReadyNotice): string {
  const who = job.customer.name ?? job.customer.waNumber;
  return notice.sent ? `${job.reference} is ready. ${who} is getting a WhatsApp message now.`
    : `${job.reference} is ready, but ${who} was not told: ${NOT_SENT[notice.reason ?? ''] ?? 'the message could not be sent'}. Tell them yourself.`;
}

/**
 * Items customers leave: a wig to revamp, a dress to alter, a phone to fix.
 * Each gets a code the customer can quote, a price from the owner's own list
 * and a ready date; marking it ready tells the customer on WhatsApp.
 */
export default function JobsPage(): React.JSX.Element {
  const [view, setView] = useState<View>('board');
  const [adding, setAdding] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const open = useJobs('open');
  const done = useJobs('closed');
  const types = useJobTypes();
  const move = useMoveJob();

  function advance(job: Job, to: JobStatus): void {
    if (to === 'CANCELLED' && !window.confirm(`Cancel ${job.reference}? The customer is not messaged.`)) return;
    move.mutate({ id: job.id, status: to }, {
      onSuccess: ({ job: moved, notice }) => setStatus(notice ? noticeText(moved, notice) : `${moved.reference} moved.`),
      onError: (error) => setStatus(error.message),
    });
  }

  const card = (job: Job) => {
    const due = job.status === 'READY' ? null : dueLabel(job.promisedAt);
    const next = NEXT[job.status];
    return (
      <article key={job.id} className="jb-card">
        <header><span className="mono">{job.reference}</span>{due && <span className={`due ${due.tone}`}>{due.text}</span>}</header>
        <b>{job.customer.name ?? job.customer.waNumber}</b>
        <p>{job.description}</p>
        {(job.optionLabel || job.price) && (
          <small>{[job.optionLabel, job.turnaroundLabel].filter(Boolean).join(' · ')}{job.price ? `${job.optionLabel ? ' · ' : ''}${formatCurrency(job.price)}` : ''}</small>
        )}
        {job.notes && <small className="note">{job.notes}</small>}
        <footer>
          {next && <Btn kind={next.to === 'READY' ? 'sig' : 'ink'} sm icon={null} disabled={move.isPending} onClick={() => advance(job, next.to)}>{next.label}</Btn>}
          <button type="button" className="cancel" disabled={move.isPending} onClick={() => advance(job, 'CANCELLED')}>Cancel</button>
        </footer>
      </article>
    );
  };

  return (
    <div className="em-page em-jobs flex flex-col gap-4">
      <div className="em-top">
        <h1>Drop-offs</h1>
        {open.data && <span className="cnt mono">{open.data.length} IN THE SHOP</span>}
        <div className="acts">
          {view === 'board' && <Btn kind={adding ? 'line' : 'ink'} sm icon={adding ? null : 'plus'} onClick={() => setAdding((a) => !a)}>{adding ? 'Close' : 'Take in an item'}</Btn>}
        </div>
      </div>

      <div className="views" role="tablist" aria-label="Drop-off views">
        {([['board', 'In the shop'], ['prices', 'Price list'], ['done', 'Collected and cancelled']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}>{label}</button>
        ))}
      </div>

      {status && <p className="jb-status" role="status">{status}</p>}

      {view === 'board' && <>
        {adding && <NewJobForm onDone={(job) => { setAdding(false); setStatus(`Saved. Give the customer the code ${job.reference}.`); }} />}
        {open.isError && <p role="alert">Drop-offs could not load. <button type="button" className="underline" onClick={() => void open.refetch()}>Try again</button></p>}
        {open.data?.length === 0 && !adding && (types.data?.length === 0 ? (
          <div className="jb-empty">
            <p>Start with your price list: what people leave with you, like a wig revamp, and what each choice costs. Then taking in an item takes seconds, and the assistant quotes your prices on WhatsApp.</p>
            <Btn kind="ink" sm icon={null} className="mt-3" onClick={() => setView('prices')}>Set up my price list</Btn>
          </div>
        ) : <p className="jb-empty">Nothing in the shop. When someone leaves an item, tap Take in an item and give them the code.</p>)}
        {open.data && open.data.length > 0 && (
          <div className="jb-board">
            {COLUMNS.map((column) => {
              const jobs = open.data.filter((job) => job.status === column.status);
              return (
                <section key={column.status} aria-label={column.title}>
                  <h2>{column.title} <Chip tone="proc">{jobs.length}</Chip></h2>
                  {jobs.map(card)}
                </section>
              );
            })}
          </div>
        )}
      </>}

      {view === 'prices' && <PriceListEditor />}

      {view === 'done' && (
        <div className="jb-done">
          {done.data?.length === 0 && <p className="jb-empty">Nothing collected yet.</p>}
          {done.data?.map((job) => (
            <div key={job.id} className="line">
              <span className="mono">{job.reference}</span>
              <span>{job.customer.name ?? job.customer.waNumber}</span>
              <span className="desc">{job.description}</span>
              <span>{job.price ? formatCurrency(job.price) : ''}</span>
              <Chip tone={job.status === 'COLLECTED' ? 'done' : 'canc'}>{job.status === 'COLLECTED' ? 'Collected' : 'Cancelled'}</Chip>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
