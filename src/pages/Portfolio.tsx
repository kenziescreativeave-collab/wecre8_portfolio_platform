import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TopNav } from '../components/TopNav';
import { bumpAnalytics, useStore, type Block, type Board, type Project } from '../store';

type Tab = 'projects' | 'boards' | 'collabs';

export default function Portfolio() {
  const { username = '' } = useParams();
  const { db, session, update } = useStore();
  const [tab, setTab] = useState<Tab>('projects');
  const [open, setOpen] = useState<Project | null>(null);

  const account = db.accounts.find((a) => a.username === username.toLowerCase());
  const profile = account ? db.profiles.find((p) => p.userId === account.id) : undefined;

  // One profile view per browser session per portfolio.
  useEffect(() => {
    if (!account) return;
    const key = `wecr8.viewed.${account.id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
    update((d) => bumpAnalytics(d, account.id, 'profileViews'));
  }, [account?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!account || !profile) {
    return (
      <div>
        <TopNav />
        <div className="container" style={{ padding: 60, textAlign: 'center' }}>
          <h1>Portfolio not found</h1>
          <Link to="/">Back to WECR8</Link>
        </div>
      </div>
    );
  }

  const isOwner = session?.userId === account.id;
  // Visitors only see published, public work. Owners see drafts in the dashboard instead.
  const visible = db.projects.filter((p) => p.userId === account.id && p.status === 'published' && p.visibility === 'public');
  const projects = [...visible].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const boards = db.boards.filter((b) => b.userId === account.id);
  const collabs = visible.filter((p) => p.collaborators.length > 0);

  const openProject = (p: Project) => {
    setOpen(p);
    update((d) => ({
      ...bumpAnalytics(d, account.id, 'projectViews'),
      projects: d.projects.map((x) => (x.id === p.id ? { ...x, views: x.views + 1 } : x)),
    }));
  };

  const accentStyle = { ['--accent' as string]: profile.accent } as CSSProperties;

  return (
    <div>
      <TopNav />
      {/* Theme and creator accent apply to portfolio content only; the navbar stays brand teal. */}
      <div className={`portfolio-theme theme-${profile.theme}`} style={{ ...accentStyle, minHeight: '100vh' }}>
      <div className={profile.banner ? 'cover' : 'cover empty'} style={profile.banner ? { backgroundImage: `url(${profile.banner})` } : undefined} />

      <div className="portfolio">
        <aside className="sidebar">
          <div className="avatar-wrap">
            <img src={profile.avatar || '/logo/Circle.svg'} alt={profile.displayName} />
          </div>
          <h1>{profile.displayName}</h1>
          <div className="meta">
            <div>{profile.availability}</div>
            {profile.title && <div>{profile.title}</div>}
            {profile.location && <div>{profile.location}</div>}
          </div>
          {profile.ctaLabel && (
            <a className="cta" href={profile.ctaUrl || '#'} onClick={() => update((d) => bumpAnalytics(d, account.id, 'ctaClicks'))}>
              {profile.ctaLabel}
            </a>
          )}
          {profile.logo && <img src={profile.logo} alt="Studio logo" style={{ maxWidth: 180, margin: '8px auto' }} />}
          {profile.about && <p className="about">{profile.about}</p>}

          {profile.socials.length > 0 && (
            <div className="social">
              <h4>Social Media</h4>
              {profile.socials.map((s, i) => (
                <a key={i} href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
              ))}
            </div>
          )}

          {profile.links.length > 0 && (
            <div className="links">
              <h4>Links</h4>
              {profile.links.slice(0, 10).map((l, i) => (
                <a key={i} href={l.url} target="_blank" rel="noreferrer">🔗 {l.label}</a>
              ))}
            </div>
          )}

          {profile.tools.length > 0 && (
            <>
              <h4>Tools</h4>
              <div className="tool-row">
                {profile.tools.map((t, i) =>
                  t.icon ? (
                    <img key={i} src={t.icon} alt={t.name} title={t.name} width={28} height={28} style={{ borderRadius: 6 }} />
                  ) : (
                    <span key={i} className="tool-chip" title={t.name}>{t.name.slice(0, 2).toUpperCase()}</span>
                  ),
                )}
              </div>
            </>
          )}

          <div className="member">
            Member Since: {new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            <div className="made-with">MADE WITH WECR8</div>
          </div>
          {isOwner && (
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
                <div className="work-card" key={p.id} onClick={() => openProject(p)} role="button" tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && openProject(p)}>
                  <img src={p.cover} alt={p.title} />
                  {p.pinned && <span className="pin-badge">PINNED</span>}
                  <div className="overlay">
                    <strong>{p.title}</strong>
                    <small>{p.categories.join(' · ')}</small>
                    <small>{profile.displayName}</small>
                  </div>
                </div>
              ))}
              {projects.length === 0 && <p className="hint">No projects yet.</p>}
            </div>
          )}

          {tab === 'boards' && <BoardGrid boards={boards} projects={db.projects} ownerName={profile.displayName} onOpen={openProject} />}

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
          myBoards={session ? db.boards.filter((b) => b.userId === session.userId) : null}
          onSave={(boardId) =>
            update((d) => ({
              ...bumpAnalytics(d, account.id, 'boardSaves'),
              boards: d.boards.map((b) =>
                b.id === boardId && !b.items.some((i) => i.kind === 'project' && i.projectId === open.id)
                  ? { ...b, items: [...b.items, { kind: 'project', projectId: open.id }] }
                  : b,
              ),
            }))
          }
        />
      )}
      </div>
    </div>
  );
}

function BoardGrid({
  boards,
  projects,
  ownerName,
  onOpen,
}: {
  boards: Board[];
  projects: Project[];
  ownerName: string;
  onOpen: (p: Project) => void;
}) {
  if (boards.length === 0) return <p className="hint">No boards yet.</p>;
  return (
    <div className="grid-3">
      {boards.map((b) => {
        const covers = b.items.slice(0, 4).map((it) =>
          it.kind === 'image' ? it.src : projects.find((p) => p.id === it.projectId)?.cover ?? '',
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
              <small>{b.category === 'community' ? 'Community board' : ownerName}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CaseStudy({
  project,
  creator,
  onClose,
  onSave,
  myBoards,
}: {
  project: Project;
  creator: string;
  onClose: () => void;
  onSave: (boardId: string) => void;
  myBoards: Board[] | null;
}) {
  const [boardId, setBoardId] = useState(myBoards?.[0]?.id ?? '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Overlay sits above the portfolio; the page underneath is never navigated, so scroll position is kept.
  return (
    <div className="case-overlay" role="dialog" aria-modal="true" aria-label={project.title} onClick={onClose}>
      <div className="case-wrap" onClick={(e) => e.stopPropagation()}>
        <div className="case-topbar">
          <button className="btn ghost" onClick={onClose}>Close ✕</button>
        </div>
        <div className="case-head">
          <h1>{project.title}</h1>
          <div className="case-meta">
            <span>By {[creator, ...project.collaborators].join(' & ')}</span>
            {project.categories.length > 0 && <span>{project.categories.join(' · ')}</span>}
            {project.tools.length > 0 && <span>Tools: {project.tools.join(', ')}</span>}
            <span>👁 {project.views.toLocaleString()}</span>
            <span>♥ {project.likes.toLocaleString()}</span>
          </div>
          {project.description && <p style={{ marginTop: 12, maxWidth: 800 }}>{project.description}</p>}
          <div className="case-actions">
            {myBoards && myBoards.length > 0 ? (
              <>
                <select value={boardId} onChange={(e) => setBoardId(e.target.value)}>
                  {myBoards.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
                </select>
                <button className="btn" disabled={saved} onClick={() => { onSave(boardId); setSaved(true); }}>
                  {saved ? 'Saved ✓' : 'Save to Board'}
                </button>
              </>
            ) : (
              <Link className="btn" to="/login">Log in to save to a board</Link>
            )}
            {project.cta.label && project.cta.url && (
              <a className="btn ghost" href={project.cta.url} target="_blank" rel="noreferrer">{project.cta.label}</a>
            )}
          </div>
        </div>

        <div className="case-stack">
          {project.blocks.map((b) => <BlockView key={b.id} block={b} title={project.title} />)}
        </div>

        {project.attachments.length > 0 && (
          <div className="case-attach">
            <h3>Downloads</h3>
            {project.attachments.map((a, i) => (
              <a key={i} className="btn ghost" href={a.src} download={a.name}>⬇ {a.name}</a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function BlockView({ block, title }: { block: Block; title: string }) {
  switch (block.type) {
    case 'image':
      return block.src ? <img src={block.src} alt={title} /> : null;
    case 'text':
      return <p className="case-text">{block.text}</p>;
    case 'video':
      return block.url ? <iframe className="case-embed" title="video" src={toEmbedUrl(block.url)} allowFullScreen /> : null;
    case 'embed':
      return block.url.startsWith('https://') ? (
        <iframe className="case-embed" title="embed" src={block.url} sandbox="allow-scripts allow-same-origin" />
      ) : null;
    case 'grid':
      return (
        <div className="case-grid">
          {block.images.map((src, i) => <img key={i} src={src} alt="" />)}
        </div>
      );
  }
}

// Converts common YouTube/Vimeo links to embeddable URLs; anything else is used as-is.
function toEmbedUrl(url: string): string {
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return url;
}
