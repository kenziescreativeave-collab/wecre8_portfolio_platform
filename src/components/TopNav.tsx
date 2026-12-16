import { Link, useLocation } from 'react-router-dom';
import { Logo } from './Logo';
import { useStore } from '../store';

// Shared header. Logged out: LOGIN. Logged in: Dashboard + My Portfolio, LOGIN hidden.
export function TopNav({ variant = 'app' }: { variant?: 'app' | 'hero' }) {
  const { db, session, signOut } = useStore();
  const location = useLocation();
  const me = session ? db.accounts.find((a) => a.id === session.userId) : undefined;
  const isActive = (path: string) => (location.pathname === path ? 'active' : '');

  if (variant === 'hero') {
    return (
      <nav className="topbar">
        <Link to="/explore">EXPLORE</Link>
        {me ? (
          <>
            <Link to="/dashboard">DASHBOARD</Link>
            <Link to={`/${me.username}`}>MY PORTFOLIO</Link>
          </>
        ) : (
          <Link to="/login">LOGIN</Link>
        )}
      </nav>
    );
  }

  return (
    <nav className="nav">
      <Link to="/" aria-label="WECR8 home" style={{ color: 'var(--ink)' }}>
        <Logo color="var(--accent)" height={36} />
      </Link>
      <div className="links">
        <Link to="/" className={isActive('/')}>HOME</Link>
        <Link to="/explore" className={isActive('/explore')}>EXPLORE</Link>
        {me && (
          <>
            <Link to="/dashboard" className={isActive('/dashboard')}>DASHBOARD</Link>
            <Link to={`/${me.username}`}>MY PORTFOLIO</Link>
            <button className="btn ghost" style={{ padding: '6px 12px' }} onClick={signOut}>Log out</button>
          </>
        )}
        {!me && <Link to="/login">LOGIN</Link>}
      </div>
    </nav>
  );
}
