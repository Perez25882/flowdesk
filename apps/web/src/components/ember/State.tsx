import type { ReactNode } from 'react';
import { Icon, type IconName } from './kit';
import '@/styles/ember/states.css';

/** Three faded list rows: the mock's picture for a list that has nothing in it yet. */
function Ghost(): React.JSX.Element {
  return (
    <div className="gh">
      {[0, 1, 2].map((i) => (
        <div key={i} className="gr" style={{ opacity: 1 - i * 0.3 }}>
          <i className="c" /><div><i style={{ width: 120 - i * 20 }} /><i style={{ width: 80 - i * 10 }} /></div><i className="p" />
        </div>
      ))}
    </div>
  );
}

/**
 * An empty or failed view, as the approved states board: a drawn picture, a
 * title, one or two sentences, and what to do next. `error` turns the picture
 * dark and can carry a small `code` naming what failed.
 */
export function StateCard({ art, title, children, actions, error = false, code }: {
  art: IconName | 'rows'; title: string; children: ReactNode; actions?: ReactNode; error?: boolean; code?: string;
}): React.JSX.Element {
  return (
    <div className={error ? 'em-state is-err' : 'em-state'} role={error ? 'alert' : undefined}>
      <div className="art" aria-hidden="true">
        {art === 'rows' ? <Ghost /> : <span className="ring"><Icon name={art} size={44} sw={1.25} /></span>}
        {code && <span className="code mono">{code}</span>}
      </div>
      <h3>{title}</h3>
      <p className="txt">{children}</p>
      {actions && <div className="acts">{actions}</div>}
    </div>
  );
}
