import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useStore, type Project } from '../store';

const CATEGORIES = ['Graphic Design', 'Photography', 'Hair & Beauty', 'Fashion & Art'];
type Mode = 'featured' | 'hire' | 'collab';

export default function Explore() {
  const { db } = useStore();
  const [q, setQ] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>('featured');

  const usernameOf = (userId: string) => db.accounts.find((a) => a.id === userId)?.username ?? '';
  const profileOf = (userId: string) => db.profiles.find((p) => p.userId === userId);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    return db.projects
      .filter((p) => {
        const prof = profileOf(p.userId);
        if (mode === 'hire' && prof?.availability !== 'Taking Clients') return false;
        if (mode === 'collab' && prof?.availability !== 'Open to Collab') return false;
        if (cats.length && !cats.some((c) => p.categories.includes(c))) return false;
        if (!term) return true;
        const hay = [p.title, p.description, ...p.categories, ...p.tools, prof?.displayName ?? '', prof?.title ?? ''].join(' ').toLowerCase();
        return hay.includes(term);
      })
      .sort((a, b) => b.likes + b.views - (a.likes + a.views));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, q, cats, mode]);

  const toggleCat = (c: string) => setCats((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  return (
    <div>
      <nav className="nav">
        <Link to="/" aria-label="WECR8 home" style={{ color: 'var(--ink)' }}>
          <Logo color="#0D9488" height={36} />
        </Link>
        <div className="links">
          <Link to="/explore">EXPLORE</Link>
          <Link to="/dashboard">DASHBOARD</Link>
          <Link to="/login">LOGIN</Link>
        </div>
      </nav>

      <div className="container" style={{ paddingTop: 20, paddingBottom: 60 }}>
        <div className="search-row">
          <input placeholder="Search projects, creators, tools…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="search-row" style={{ margin: '0 0 12px' }}>
          {CATEGORIES.map((c) => (
            <button key={c} className={`chip ${cats.includes(c) ? 'on' : ''}`} onClick={() => toggleCat(c)}>
              {c}
            </button>
          ))}
        </div>
        <div className="tabs" style={{ paddingTop: 0 }}>
          <button className={mode === 'featured' ? 'active' : ''} onClick={() => setMode('featured')}>Featured Work & Opportunities</button>
          <button className={mode === 'hire' ? 'active' : ''} onClick={() => setMode('hire')}>Hire Creatives</button>
          <button className={mode === 'collab' ? 'active' : ''} onClick={() => setMode('collab')}>Open to Collab</button>
        </div>

        <div className="explore-grid">
          {results.map((p: Project) => {
            const prof = profileOf(p.userId);
            return (
              <Link key={p.id} to={`/${usernameOf(p.userId)}`} className="explore-card" style={{ color: 'inherit' }}>
                <img src={p.cover} alt={p.title} />
                <div className="cap">
                  <strong>{p.title}</strong>
                  <div style={{ fontSize: 12, opacity: 0.9 }}>
                    {prof?.displayName} · {prof?.availability}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
        {results.length === 0 && <p className="hint" style={{ textAlign: 'center', marginTop: 40 }}>No matching work yet.</p>}
      </div>
    </div>
  );
}
