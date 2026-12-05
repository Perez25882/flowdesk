import { Link, useNavigate } from 'react-router-dom';
import { isAuthenticated } from '@/hooks/useAuth';
import { Btn, BtnLink, EmLogo, OrderChip } from '@/components/ember/kit';
import '@/styles/ember/states.css';

/**
 * A real 404, as the approved mock.
 *
 * The router previously sent every unmatched path to the landing page, so a
 * signed-in owner who mistyped a URL was silently shown a marketing page
 * inviting them to start a free trial they are already paying for. That reads
 * as a broken product.
 *
 * This says what happened and offers the way back that fits who is asking.
 */
export default function NotFoundPage(): React.JSX.Element {
  const navigate = useNavigate();
  const authed = isAuthenticated();

  return (
    <div className="em-404">
      <div className="gridbg" aria-hidden="true" />
      <div className="glow" aria-hidden="true" />
      <header className="bar">
        <Link to="/"><EmLogo /><span className="sr-only">Flowdesk home</span></Link>
        <span className="mono">ERROR 404</span>
      </header>
      <div className="tk" aria-hidden="true"><span className="mono">ORDER #404</span><b>This page</b><OrderChip status="CANCELLED" /></div>
      <main className="c">
        <div className="n num" aria-hidden="true">404</div>
        <h1>This page isn’t on the shelf.</h1>
        <p>The link may be old, or the page has moved. Your orders and chats are where you left them.</p>
        <div className="acts">
          {authed ? (
            <>
              <BtnLink to="/dashboard" kind="sig" icon="right">Back to today</BtnLink>
              <Btn kind="ghost" icon={null} onClick={() => navigate(-1)}>Go back one page</Btn>
            </>
          ) : (
            <>
              <BtnLink to="/" kind="sig" icon="right">Back to Flowdesk home</BtnLink>
              <BtnLink to="/login" kind="ghost" icon={null}>Go to sign in</BtnLink>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
