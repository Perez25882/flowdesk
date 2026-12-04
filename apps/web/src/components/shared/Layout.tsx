import { useEffect } from 'react';
import '@/styles/ember/shell.css';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { getNavItem, mayOpenNavigation } from '@/config/navigation';
import { getUserRole, isOwner } from '@/hooks/useAuth';
import WhatsAppHealthBanner from './WhatsAppHealthBanner';
import SetupGuide from './SetupGuide';
import { useSSE } from '@/hooks/useSSE';
import Sidebar from './Sidebar';
import TopBar from './TopBar';
import BottomNav from './BottomNav';

export default function Layout(): React.JSX.Element {
  const location = useLocation();
  const item = getNavItem(location.pathname);
  const authorized = !item || mayOpenNavigation(item, getUserRole());
  useEffect(() => {
    if (!location.hash) document.getElementById('main')?.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  // Establish the singleton SSE connection for the entire dashboard tree.
  // Idempotent, multiple components can call useSSE without spawning new
  // EventSources.
  useSSE();

  return (
    <div className="em-page em-app">
      {/* First stop in the tab order. Without it, a keyboard user pages
          through the whole sidebar on every navigation. */}
      <a href="#main" className="fd-skip-link">
        Skip to content
      </a>

      <Sidebar />
      <TopBar />

      <main id="main" tabIndex={-1} className="main">
        {/* Above every page: a dead WhatsApp connection stops the whole
            product working, so it must not be buried in Settings. */}
        <div className="stack">
          {isOwner() && <WhatsAppHealthBanner />}
          {isOwner() && <SetupGuide />}
          {authorized ? <Outlet /> : <section className="core" style={{ padding: 24 }}>
            <h1 style={{ fontSize: 22, fontWeight: 600 }}>Access restricted</h1>
            <p style={{ margin: '10px 0', color: 'var(--mute)' }}>Your current role cannot open this workspace.</p>
            <Link style={{ textDecoration: 'underline' }} to="/dashboard">Return to overview</Link>
          </section>}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
