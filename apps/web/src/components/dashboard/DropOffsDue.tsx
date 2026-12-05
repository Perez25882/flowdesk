import { Link } from 'react-router-dom';
import { useJobs } from '@/hooks/useJobs';
import { isLate, jobsDue } from '@/lib/jobs-due';
import { customerLabel } from '@/lib/utils';

const readyLine = (ready: number): string => (ready === 0 ? '' : `${ready} ready to collect.`);

/** The overview card for shops that take drop-offs: what is late, what is due today, what waits to be collected. */
export default function DropOffsDue({ compact = false }: { compact?: boolean }): React.JSX.Element | null {
  const open = useJobs('open');
  const { due, late, ready } = jobsDue(open.data ?? []);

  if (compact) {
    if (!open.data) return null;
    const first = due[0];
    return (
      <Link to="/jobs" className="k nb">
        <div className="l">Drop-offs due{due.length > 0 && <span className="mono">{late > 0 ? `${late} LATE` : due.length}</span>}</div>
        {first ? <><b>{first.description}</b><small>{customerLabel(first.customer)} · {first.reference}</small></> : <small>Nothing due today.</small>}
        {ready > 0 && <small> {readyLine(ready)}</small>}
      </Link>
    );
  }

  return (
    <section className="k" aria-labelledby="dropoffs-due">
      <div className="hd title" id="dropoffs-due">Drop-offs due <span className="mono">{due.length}</span></div>
      {open.isError ? (
        <p className="quiet" role="alert">Drop-offs could not load. <button type="button" style={{ textDecoration: 'underline' }} onClick={() => void open.refetch()}>Try again</button></p>
      ) : due.length === 0 ? (
        <p className="quiet">{open.isPending ? 'Loading…' : `Nothing due today. ${readyLine(ready)}`}</p>
      ) : (
        <>
          <div className="slots">
            {due.slice(0, 4).map((job) => (
              <Link key={job.id} to="/jobs" className="slot" style={{ color: 'inherit', textDecoration: 'none' }}>
                <span className="tm mono">{isLate(job) ? 'LATE' : 'TODAY'}</span>
                <div className={isLate(job) ? 'bk now' : 'bk'}><b>{job.description}</b><small>{customerLabel(job.customer)} · {job.reference}</small></div>
              </Link>
            ))}
          </div>
          {(due.length > 4 || ready > 0) && <p className="quiet">{due.length > 4 ? `${due.length - 4} more due. ` : ''}{readyLine(ready)}</p>}
        </>
      )}
    </section>
  );
}
