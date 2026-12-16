import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { We8Badge } from '../components/Logo';
import { useStore, type Project, type Profile, type DB } from '../store';

type Tab = 'projects' | 'boards' | 'collabs';

export default function Portfolio() {
  const { username = '' } = useParams();
  const { db, session, update } = useStore();
  const [tab, setTab] = useState<Tab>('projects');
  const [open, setOpen] = useState<Project | null>(null);

  const account = db.accounts.find((a) => a.username === username.toLowerCase());
  const profile = account ? db.profiles.find((p) => p.userId === account.id) : undefined;

  // Count one profile view per browser session per portfolio.
  useEffect(() => {
    if (!account) return;
    const key = `wecr8.viewed.${account.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    update((d) => bump(d, account.id, (a) => ({ ...a, profileViews: a.profileViews + 1 })));
  }, [account?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!account || !profile) {
    return (
      <div className="container" style={{ padding: 60, textAlign: 'center' }}>
        <h1>Portfolio not found</h1>
        <Link to="/">Back to WECR8</Link>
      </div>
    );
  }

  const projects = db.projects
    .filter((p) => p.userId === account.id)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const boards = db.boards.filter((b) => b.userId === account.id);
  const collabs = db.projects.filter((p) => p.collaborators.length > 0 && p.userId === account.id);

  const openProject = (p: Project) => {
    setOpen(p);
    update((d) => ({ ...d, projects: d.projects.map((x) => (x.id === p.id ? { ...x, views: x.views + 1 } : x)) }));
    update((d) => bump(d, account.id, (a) => ({ ...a, projectViews: a.projectViews + 1 })));
  };

  const ctaClick = () => {
    update((d) => bump(d, account.id, (a) => ({ ...a, ctaClicks: a.ctaClicks + 1 })));
  };

  const accentStyle = { ['--accent' as string]: profile.accent } as CSSProperties;

  return (
    <div style={accentStyle}>
      <div className={profile.banner ? 'cover' : 'cover empty'} style={profile.banner ? { backgroundImage: `url(${profile.banner})` } : undefined}>
        <div className="we8-pos">
          <We8Badge size={56} />
        </div>
      </div>

      <div className="portfolio">
        <aside className="sidebar">
          <div className="avatar-wrap">
            {profile.avatar && <img src={profile.avatar} alt={profile.displayName} />}
          </div>
          <h1>{profile.displayName}</h1>
          <div className="meta">
            <div>{profile.availability}</div>
            {profile.title && <div>{profile.title}</div>}
            {profile.location && <div>{profile.location}</div>}
          </div>
          {profile.ctaLabel && (
            <a className="cta" href={profile.ctaUrl || '#'} onClick={ctaClick}>
              {profile.ctaLabel}
            </a>
          )}
          {profile.logo && <img src={profile.logo} alt="Studio logo" style={{ maxWidth: 180, margin: '8px auto' }} />}
          {profile.about && <p className="about">{profile.about}</p>}

          {(profile.socials.pinterest || profile.socials.instagram) && (
            <div className="social">
              <h4>Social Media</h4>
              {profile.socials.pinterest && <a href={profile.socials.pinterest} target="_blank" rel="noreferrer">Pinterest</a>}
              {profile.socials.instagram && <a href={profile.socials.instagram} target="_blank" rel="noreferrer">Instagram</a>}
            </div>
          )}

          {profile.links.length > 0 && (
            <div className="links">
              <h4>Links</h4>
              {profile.links.slice(0, 10).map((l) => (
                <a key={l.label + l.url} href={l.url} target="_blank" rel="noreferrer">
                  🔗 {l.label}
                </a>
              ))}
            </div>
          )}

          {profile.tools.length > 0 && (
            <>
              <h4>Tools</h4>
              <div className="tool-row">
                {profile.tools.map((t) =>
                  t.icon ? (
                    <img key={t.name} src={t.icon} alt={t.name} title={t.name} width={28} height={28} style={{ borderRadius: 6 }} />
                  ) : (
                    <span key={t.name} className="tool-chip" title={t.name}>
                      {t.name.slice(0, 2).toUpperCase()}
                    </span>
                  ),
                )}
              </div>
            </>
          )}

          <div className="member">
            Member Since: {new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            <div className="made-with">MADE WITH WECR8</div>
          </div>
          {session?.userId === account.id && (
            <p style={{ textAlign: 'center', marginTop: 12 }}>
              <Link to="/dashboard">Edit in dashboard</Link>
            </p>
          )}
        </aside>

        <main>
          <nav className="tabs">
            <button className={tab === 'projects' ? 'active' : ''} onClick={() => setTab('projects')}>Projects</button>
            <button className={tab === 'boards' ? 'active' : ''} onClick={() => setTab('boards')}>Boards</button>
            <button className={tab === 'collabs' ? 'active' : ''} onClick={() => setTab('collabs')}>Collaborations</button>
          </nav>

          {tab === 'projects' && (
            <div className="grid-3">
              {projects.map((p) => (
                <ProjectCard key={p.id} p={p} creator={profile.displayName} onOpen={() => openProject(p)} />
              ))}
              {projects.length === 0 && <p className="hint">No projects yet.</p>}
            </div>
          )}

          {tab === 'boards' && (
            <div className="grid-3">
              {boards.map((b) => {
                const covers = b.items.slice(0, 4).map((it) =>
                  it.kind === 'image' ? it.src : db.projects.find((p) => p.id === it.projectId)?.cover ?? '',
                );
                return (
                  <div className="board" key={b.id}>
                    <div className="board-grid">
                      {[0, 1, 2, 3].map((i) =>
                        covers[i] ? <img key={i} src={covers[i]} alt="" /> : <div key={i} style={{ background: '#e7e7e7' }} />,
                      )}
                    </div>
                    <div className="board-title">
                      {b.title}
                      <small>{profile.displayName}</small>
                    </div>
                  </div>
                );
              })}
              {boards.length === 0 && <p className="hint">No boards yet.</p>}
            </div>
          )}

          {tab === 'collabs' && (
            <div className="grid-3">
              {collabs.map((p) => (
                <div className="collab-card" key={p.id} onClick={() => openProject(p)} style={{ cursor: 'pointer' }}>
                  <img src={p.cover} alt={p.title} />
                  <div className="caption">
                    <strong>{p.title}</strong>
                    <div style={{ fontSize: 12 }}>{[profile.displayName, ...p.collaborators].join(' & ')}</div>
                  </div>
                </div>
              ))}
              {collabs.length === 0 && <p className="hint">No collaborations yet.</p>}
            </div>
          )}
        </main>
      </div>

      {open && (
        <CaseStudy
          project={open}
          creator={profile.displayName}
          onClose={() => setOpen(null)}
          canSave={!!session}
          onSave={(boardId) => {
            if (!session) return;
            update((d) => ({
              ...bump(d, account.id, (a) => ({ ...a, boardSaves: a.boardSaves + 1 })),
              boards: d.boards.map((b) =>
                b.id === boardId && !b.items.some((i) => i.kind === 'project' && i.projectId === open.id)
                  ? { ...b, items: [...b.items, { kind: 'project', projectId: open.id }] }
                  : b,
              ),
            }));
          }}
          myBoards={session ? db.boards.filter((b) => b.userId === session.userId) : []}
        />
      )}
    </div>
  );
}

export function bump(
  d: DB,
  userId: string,
  fn: (a: Profile['analytics']) => Profile['analytics'],
): DB {
  return {
    ...d,
    profiles: d.profiles.map((p) => (p.userId === userId ? { ...p, analytics: fn(p.analytics) } : p)),
  };
}

function ProjectCard({ p, creator, onOpen }: { p: Project; creator: string; onOpen: () => void }) {
  return (
    <div className="work-card" onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && onOpen()}>
      <img src={p.cover} alt={p.title} />
      {p.pinned && <span className="pin-badge">PINNED</span>}
      <div className="overlay">
        <strong>{p.title}</strong>
        <small>{p.categories.join(' · ')}</small>
        <small>{creator}</small>
      </div>
    </div>
  );
}

function CaseStudy({
  project,
  creator,
  onClose,
  canSave,
  onSave,
  myBoards,
}: {
  project: Project;
  creator: string;
  onClose: () => void;
  canSave: boolean;
  onSave: (boardId: string) => void;
  myBoards: { id: string; title: string }[];
}) {
  const [boardId, setBoardId] = useState(myBoards[0]?.id ?? '');
  const [saved, setSaved] = useState(false);
  const collabs = useMemo(() => [creator, ...project.collaborators].join(' & '), [creator, project.collaborators]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="case-overlay" role="dialog" aria-modal="true">
      <button className="btn ghost close-btn" style={{ background: '#fff' }} onClick={onClose}>
        Close ✕
      </button>
      <div className="case-wrap">
        <div className="case-head">
          <h1>{project.title}</h1>
          <div className="case-meta">
            <span>By {collabs}</span>
            <span>{project.categories.join(' · ')}</span>
            {project.tools.length > 0 && <span>Tools: {project.tools.join(', ')}</span>}
            <span>👁 {project.views.toLocaleString()}</span>
            <span>♥ {project.likes.toLocaleString()}</span>
          </div>
          {project.description && <p style={{ marginTop: 12, maxWidth: 800 }}>{project.description}</p>}
          <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap', alignItems: 'center' }}>
            {canSave && myBoards.length > 0 ? (
              <>
                <select value={boardId} onChange={(e) => setBoardId(e.target.value)} style={{ padding: 8, borderRadius: 8 }}>
                  {myBoards.map((b) => (
                    <option key={b.id} value={b.id}>{b.title}</option>
                  ))}
                </select>
                <button className="btn" onClick={() => { onSave(boardId); setSaved(true); }} disabled={saved}>
                  {saved ? 'Saved ✓' : 'Save to Board'}
                </button>
              </>
            ) : (
              <Link className="btn" to="/login">Log in to save to a board</Link>
            )}
          </div>
        </div>

        <div className="case-stack">
          {project.slices.map((s, i) => (
            <img key={i} src={s.src} alt={`${project.title} ${i + 1}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
