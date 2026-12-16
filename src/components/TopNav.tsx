import { Link, useLocation } from 'react-router-dom';
import type { CSSProperties } from 'react';
import { Logo } from './Logo';
import { useStore } from '../store';

const BRAND_TEAL = '#0D9488';
// Navbar is always brand teal, even when rendered inside a page that sets a user-custom accent.
const brandVars = { ['--accent' as string]: BRAND_TEAL } as CSSProperties;

// Shared header. Logged out: LOGIN button. Logged in: Dashboard + My Portfolio + LOG OUT button.
export function TopNav({ variant = 'app' }: { variant?: 'app' | 'hero' }) {
  const { db, session, signOut } = useStore();
  const location = useLocation();
  const me = session ? db.accounts.find((a) => a.id === session.userId) : undefined;
  const isActive = (path: string) => (location.pathname === path ? 'active' : '');

  if (variant === 'hero') {
    return (
      <nav className="topbar" style={brandVars}>
        <Link to="/" aria-label="WECR8 home" className="topbar-logo">
          <Logo color="#FFFFFF" height={36} />
        </Link>
        <div className="links">
          <Link to="/explore">EXPLORE</Link>
          {me ? (
            <>
              <Link to="/dashboard">DASHBOARD</Link>
              <button type="button" className="nav-btn" onClick={signOut}>LOG OUT</button>
            </>
          ) : (
            <Link to="/login" className="nav-btn">LOGIN</Link>
          )}
        </div>
      </nav>
    );
  }

  return (
    <nav className="nav" style={brandVars}>
      <Link to="/" aria-label="WECR8 home" style={{ color: BRAND_TEAL }}>
        <Logo color={BRAND_TEAL} height={36} />
      </Link>
      <div className="links">
        <Link to="/" className={isActive('/')}>HOME</Link>
        <Link to="/explore" className={isActive('/explore')}>EXPLORE</Link>
        {me && (
          <>
            <Link to="/dashboard" className={isActive('/dashboard')}>DASHBOARD</Link>
            <button type="button" className="nav-btn" onClick={signOut}>LOG OUT</button>
          </>
        )}
        {!me && <Link to="/login" className="nav-btn">LOGIN</Link>}
      </div>
    </nav>
  );
}
