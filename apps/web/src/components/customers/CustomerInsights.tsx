import { Link } from 'react-router-dom';
import { useCustomerInsights } from '@/hooks/useCustomerInsights';
import { Btn } from '@/components/ember/kit';
import { formatCurrency } from '@/lib/utils';

/**
 * Who the customers are, and where the conversations die.
 *
 * Two questions, and the second is the one nobody can currently answer. A shop
 * sees a hundred conversations and eight orders and has no way to find out
 * which step lost the other ninety-two.
 *
 * "Going quiet" is deliberately a list of names rather than a number. A count
 * of at-risk customers is a statistic; a name, what they usually spend and how
 * long it has been is something an owner can act on in the next ten minutes,
 * which is the only kind of insight that changes anything.
 *
 * Styled for the right side of the customers page (customers.css `.pat`).
 */
export default function CustomerInsights(): React.JSX.Element {
  const { data, isLoading, isError, refetch } = useCustomerInsights();

  if (isLoading) return <div className="empty" role="status">Loading patterns…</div>;
  if (isError || !data) {
    return (
      <div className="empty" role="alert">
        <b>Patterns could not load</b>
        <Btn kind="line" sm icon={null} onClick={() => void refetch()}>Try again</Btn>
      </div>
    );
  }

  const topOfFunnel = data.funnel[0]?.reached ?? 0;
  const worst = data.worstStep;
  const stage = (s: string): string => data.funnel.find((f) => f.stage === s)?.label.toLowerCase() ?? s;

  return (
    <div className="pat">
      <div>
        <h2>Patterns</h2>
        <p className="lede">Across {data.totalCustomers} customers. Pick someone on the left to open them.</p>
      </div>

      {/* An empty segment is honest but not worth a tile. */}
      <div className="segs">
        {data.segments.filter((segment) => segment.count > 0).map((segment) => (
          <div key={segment.segment}>
            <span className="label">{segment.title}</span>
            <b className={`num${segment.segment === 'at_risk' ? ' warn' : ''}`}>{segment.count}</b>
            <small>{segment.blurb}</small>
            {segment.value > 0 && <small className="num">{formatCurrency(segment.value)} spent between them</small>}
          </div>
        ))}
      </div>

      <section>
        <h3 className="h3">Going quiet</h3>
        {data.goingQuiet.length === 0 ? (
          <p className="none">Nobody is overdue against their usual pattern. That is the good version of this list.</p>
        ) : (
          <>
            <p className="none" style={{ margin: '4px 0 8px' }}>These people buy on a rhythm and have gone past it. Most valuable first.</p>
            <div className="quiet">
              {data.goingQuiet.map((customer) => (
                <Link key={customer.id} to={`/customers/${customer.id}`}>
                  <b>{customer.name || customer.waNumber}</b>
                  <small>
                    {customer.daysSilent !== null && `${customer.daysSilent}d quiet`}
                    {customer.typicalGapDays !== null && ` · usually every ${customer.typicalGapDays}d`}
                  </small>
                  <span className="num">{formatCurrency(customer.totalSpend)}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>

      <section>
        <h3 className="h3" style={{ marginBottom: 12 }}>Where conversations stop</h3>
        <div className="fun">
          {data.funnel.map((step) => (
            <div key={step.stage}>
              <div className="st">
                <span>{step.label}</span>
                <span className="num">{step.reached}{step.stoppedHere > 0 && <small>{step.stoppedHere} stopped here</small>}</span>
              </div>
              {/* Scaled against the top of the funnel, so the bars are comparable. */}
              <div className="tr2" role="presentation"><i style={{ width: `${topOfFunnel > 0 ? (step.reached / topOfFunnel) * 100 : 0}%` }} /></div>
            </div>
          ))}
          {worst && (
            <p className="worst">
              Your biggest loss is between <b>{stage(worst.from)}</b> and <b>{stage(worst.to)}</b>:{' '}
              <span className="num">{worst.lost}</span> people, which is <span className="num">{Math.round(worst.rate * 100)}%</span> of everyone who got that far.
            </p>
          )}
          {data.truncated && <p className="none">You have more customers than this page reads at once. These figures cover your most recent ones.</p>}
        </div>
      </section>
    </div>
  );
}
