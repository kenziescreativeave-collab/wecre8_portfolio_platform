import { useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TopNav } from '../components/TopNav';
import {
  ACCEPTED_TYPES,
  emptyProject,
  readImage,
  uid,
  useStore,
  type Availability,
  type Board,
  type BoardCategory,
  type DB,
  type Labeled,
  type Profile,
  type Project,
} from '../store';

type Tab = 'projects' | 'boards' | 'collabs';
const AVAILABILITY: Availability[] = ['Taking Clients', 'Open to Collab', 'Not Available'];

export default function Dashboard() {
  const { db, session, update } = useStore();
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>('projects');
  const userId = session!.userId;
  const account = db.accounts.find((a) => a.id === userId)!;
  const profile = db.profiles.find((p) => p.userId === userId)!;
  const projects = db.projects.filter((p) => p.userId === userId);
  const boards = db.boards.filter((b) => b.userId === userId);
  const sharedBoards = db.boards.filter((b) => b.userId !== userId && (b.members ?? []).includes(userId));
  const collabs = projects.filter((p) => p.collaborators.length > 0);

  const setProfile = (patch: Partial<Profile>) =>
    update((d) => ({ ...d, profiles: d.profiles.map((p) => (p.userId === userId ? { ...p, ...patch } : p)) }));

  const createProject = () => {
    const p = emptyProject(userId);
    update((d) => ({ ...d, projects: [p, ...d.projects] }));
    nav(`/dashboard/project/${p.id}`);
  };

  const onImage = (key: 'avatar' | 'banner' | 'logo') => async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const data = await readImage(f);
    if (data) setProfile({ [key]: data } as Partial<Profile>);
  };

  const accent = { ['--accent' as string]: profile.accent } as CSSProperties;

  return (
    <div>
      <TopNav />
      <div className={`portfolio-theme theme-${profile.theme}`} style={{ ...accent, minHeight: '100vh' }}>

      {/* Banner upload zone: the whole banner is the upload target */}
      <label
        className={profile.banner ? 'cover banner-zone' : 'cover empty banner-zone'}
        style={profile.banner ? { backgroundImage: `url(${profile.banner})` } : undefined}
        aria-label="Upload banner image"
      >
        {!profile.banner && (
          <div className="banner-empty">
            <strong>Add a Banner Image</strong>
            <span>Dimensions 3200 x 410px</span>
          </div>
        )}
        <input type="file" accept={ACCEPTED_TYPES.join(',')} hidden onChange={onImage('banner')} />
      </label>

      <div className="dash-layout">
        <aside className="sidebar dash-sidebar">
          {/* Profile picture: the large overlapping circle is strictly the user's photo */}
          <label className="avatar-upload" title="Add a profile picture">
            {profile.avatar ? (
              <img src={profile.avatar} alt={profile.displayName} />
            ) : (
              <span className="avatar-empty">Add a<br />Profile Picture</span>
            )}
            <input type="file" accept={ACCEPTED_TYPES.join(',')} hidden onChange={onImage('avatar')} />
          </label>

          <div className="dash-identity">
            <h1 className="sidebar-name">{profile.displayName}</h1>
            <Link to="/dashboard/settings" className="mini-link">Account settings</Link>
            <InlineSelect label="Edit Availability" value={profile.availability} options={AVAILABILITY} onSave={(v) => setProfile({ availability: v as Availability })} />
            <InlineText value={profile.title} label="Edit Title" placeholder="Brand Design | Clothing Mockups" onSave={(v) => setProfile({ title: v })} />
            <InlineText value={profile.location} label="Edit Location" onSave={(v) => setProfile({ location: v })} />
          </div>

          <CtaEditor profile={profile} setProfile={setProfile} />

          <div className="side-section">
            <label className="logo-drop">
              {profile.logo ? <img src={profile.logo} alt="Studio logo" /> : <span>Logo Upload<br />Optional ⬆</span>}
              <input type="file" accept={ACCEPTED_TYPES.join(',')} hidden onChange={onImage('logo')} />
            </label>
          </div>

          <div className="side-section">
            <label className="side-label" htmlFor="dash-about">Add Description &amp; Header</label>
            <textarea id="dash-about" className="about-box" value={profile.about} onChange={(e) => setProfile({ about: e.target.value })} />
          </div>

          <ListEditor
            title="Social Media Links"
            addLabel="Add Social"
            items={profile.socials}
            placeholders={['Platform (e.g. Pinterest)', 'https://…']}
            onChange={(socials) => setProfile({ socials })}
          />
          <ListEditor
            title="Links (Up to 10)"
            addLabel="Add Link"
            items={profile.links}
            max={10}
            placeholders={['Label', 'https://…']}
            onChange={(links) => setProfile({ links })}
          />
          <ToolEditor tools={profile.tools} onChange={(tools) => setProfile({ tools })} />

          <div className="side-section">
            <span className="side-label">Appearance</span>
            <div className="seg" role="group" aria-label="Portfolio theme">
              <button type="button" className={profile.theme === 'light' ? 'on' : ''} onClick={() => setProfile({ theme: 'light' })}>Light</button>
              <button type="button" className={profile.theme === 'dark' ? 'on' : ''} onClick={() => setProfile({ theme: 'dark' })}>Dark</button>
            </div>
            <label className="side-label" htmlFor="accent">Accent color (buttons, tabs, links)</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input id="accent" className="swatch" type="color" value={profile.accent} onChange={(e) => setProfile({ accent: e.target.value })} />
              <span className="hint">{profile.accent}</span>
            </div>
          </div>

          <div className="member">
            Member Since: {new Date(profile.memberSince).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            <div className="made-with">MADE WITH WECR8</div>
          </div>
        </aside>

        <main className="dash-main">
          <div className="stat-row">
            <StatCard label="Board saves" value={profile.analytics.boardSaves} />
            <StatCard label="Project views" value={profile.analytics.projectViews} />
            <StatCard label="Profile views" value={profile.analytics.profileViews} />
          </div>

          <nav className="tabs">
            <button className={tab === 'projects' ? 'active' : ''} onClick={() => setTab('projects')}>Projects</button>
            <button className={tab === 'boards' ? 'active' : ''} onClick={() => setTab('boards')}>Boards</button>
            <button className={tab === 'collabs' ? 'active' : ''} onClick={() => setTab('collabs')}>Collaborations</button>
            <a href={`/${account.username}`} target="_blank" rel="noopener noreferrer" style={{ marginLeft: 'auto', fontSize: 13, alignSelf: 'center' }}>View public page →</a>
          </nav>

          <div className="dash-panel">
            {tab === 'projects' && <ProjectsTab projects={projects} onCreate={createProject} update={update} />}
            {tab === 'boards' && <BoardsTab db={db} userId={userId} boards={boards} sharedBoards={sharedBoards} update={update} />}
            {tab === 'collabs' && <CollabsTab projects={collabs} />}
          </div>
        </main>
      </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <b>{value.toLocaleString()}</b>
    </div>
  );
}

// Inline text that displays as a trigger ("Edit Title") and turns into an input when clicked.
function InlineText({
  value,
  label,
  placeholder,
  className,
  onSave,
}: {
  value: string;
  label: string;
  placeholder?: string;
  className?: string;
  onSave: (v: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!editing) {
    return (
      <button type="button" className={`inline-trigger ${className ?? ''}`} onClick={() => { setDraft(value); setEditing(true); }}>
        {className ? value || 'Display Name' : value || label}
      </button>
    );
  }
  return (
    <input
      autoFocus
      className="inline-input"
      aria-label={label}
      placeholder={placeholder ?? label}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => { onSave(draft.trim()); setEditing(false); }}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
    />
  );
}

function InlineSelect({ label, value, options, onSave }: { label: string; value: string; options: string[]; onSave: (v: string) => void }) {
  const [editing, setEditing] = useState(false);
  if (!editing) {
    return (
      <div className="status-row">
        <button type="button" className="status-pill" onClick={() => setEditing(true)} aria-label={label}>
          {value || 'Set availability'}
        </button>
        <button type="button" className="icon-btn" onClick={() => setEditing(true)} aria-label={label} title={label}>✎</button>
      </div>
    );
  }
  return (
    <select autoFocus aria-label={label} className="inline-input status-select" value={value} onBlur={() => setEditing(false)}
      onChange={(e) => { onSave(e.target.value); setEditing(false); }}>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

function CtaEditor({ profile, setProfile }: { profile: Profile; setProfile: (p: Partial<Profile>) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="side-section">
      <button type="button" className="cta-pill" onClick={() => setOpen(!open)}>
        {profile.ctaLabel || 'Edit Link & Button Text'}
      </button>
      {open && (
        <div className="field" style={{ marginTop: 8 }}>
          <input placeholder="Button text (e.g. Book Me)" value={profile.ctaLabel} onChange={(e) => setProfile({ ctaLabel: e.target.value })} />
          <input placeholder="Button link (mailto: or https:)" value={profile.ctaUrl} onChange={(e) => setProfile({ ctaUrl: e.target.value })} />
        </div>
      )}
    </div>
  );
}

// List of label/url pairs with a + button to add.
function ListEditor({
  title,
  addLabel,
  items,
  placeholders,
  max,
  onChange,
}: {
  title: string;
  addLabel: string;
  items: Labeled[];
  placeholders: [string, string];
  max?: number;
  onChange: (items: Labeled[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');
  const full = max !== undefined && items.length >= max;
  const close = () => { setLabel(''); setUrl(''); setOpen(false); };
  const save = () => {
    if (!label.trim() || !url.trim() || full) return;
    onChange([...items, { label: label.trim(), url: url.trim() }]);
    close();
  };
  return (
    <div className="side-section">
      <h4>{title}</h4>
      {items.map((it, i) => (
        <div className="side-item" key={i}>
          <a href={it.url} target="_blank" rel="noreferrer">{it.label}</a>
          <button className="icon-btn danger" aria-label={`Remove ${it.label}`} onClick={() => onChange(items.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      {!open && !full && (
        <button type="button" className="add-trigger" onClick={() => setOpen(true)}>+ {addLabel}</button>
      )}
      {open && (
        <div className="link-add">
          <input placeholder={placeholders[0]} value={label} onChange={(e) => setLabel(e.target.value)} aria-label={`${title} label`} autoFocus />
          <input placeholder={placeholders[1]} value={url} onChange={(e) => setUrl(e.target.value)} aria-label={`${title} URL`} />
          <div className="link-add-actions">
            <button type="button" className="mini-btn" onClick={close}>Cancel</button>
            <button type="button" className="mini-btn on" onClick={save}>Save</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolEditor({ tools, onChange }: { tools: Profile['tools']; onChange: (t: Profile['tools']) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('');
  const close = () => { setName(''); setIcon(''); setOpen(false); };
  const save = () => {
    if (!name.trim()) return;
    onChange([...tools, { name: name.trim(), icon }]);
    close();
  };
  return (
    <div className="side-section">
      <h4>Tools</h4>
      <div className="tool-row">
        {tools.map((t, i) => (
          <button key={i} className="tool-chip" title={`Remove ${t.name}`} onClick={() => onChange(tools.filter((_, j) => j !== i))}>
            {t.icon ? <img src={t.icon} alt={t.name} /> : t.name.slice(0, 2).toUpperCase()}
          </button>
        ))}
      </div>
      {!open && (
        <button type="button" className="add-trigger" onClick={() => setOpen(true)}>+ Add Tool</button>
      )}
      {open && (
        <div className="link-add">
          <input placeholder="Tool name or website" value={name} onChange={(e) => setName(e.target.value)} aria-label="Tool name" autoFocus />
          <input placeholder="Icon URL (optional)" value={icon} onChange={(e) => setIcon(e.target.value)} aria-label="Tool icon URL" />
          <label className="hint file-pick">
            Or upload icon
            <input type="file" accept="image/png,image/jpeg,image/gif" onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const d = await readImage(f);
              if (d) setIcon(d);
              if (!name.trim()) setName(f.name.replace(/\.\w+$/, ''));
            }} />
          </label>
          <div className="link-add-actions">
            <button type="button" className="mini-btn" onClick={close}>Cancel</button>
            <button type="button" className="mini-btn on" onClick={save}>Save</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectsTab({ projects, onCreate, update }: { projects: Project[]; onCreate: () => void; update: (fn: (d: DB) => DB) => void }) {
  if (projects.length === 0) {
    return (
      <div className="get-started">
        <h2>GET STARTED</h2>
        <p>
          Create a personalized portfolio that puts your work, skills, and creativity on display. Whether you're a designer,
          photographer, hairstylist, or artist, WeCre8 gives you a space to call your own.
        </p>
        <button className="btn big" onClick={onCreate}>Create a project</button>
      </div>
    );
  }
  const setProject = (id: string, p: Partial<Project>) =>
    update((d) => ({ ...d, projects: d.projects.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  return (
    <>
      <div className="panel-head">
        <span className="hint">{projects.length} project(s)</span>
        <button className="btn" onClick={onCreate}>+ New project</button>
      </div>
      <div className="grid-3">
        {projects.map((p) => (
          <div className="work-card" key={p.id}>
            <img src={p.cover || undefined} alt={p.title} style={{ background: '#d9d9d9' }} />
            {p.pinned && <span className="pin-badge">PINNED</span>}
            {p.status === 'draft' && <span className="pin-badge" style={{ top: 'auto', bottom: 8, right: 8 }}>DRAFT</span>}
            <div className="overlay">
              <strong>{p.title || 'Untitled project'}</strong>
              <small>{p.categories.join(' · ')}</small>
              <div className="card-tools">
                <Link className="mini-btn" to={`/dashboard/project/${p.id}`}>Edit</Link>
                <button className="mini-btn" onClick={() => setProject(p.id, { pinned: !p.pinned })}>{p.pinned ? 'Unpin' : 'Pin'}</button>
                <button className="mini-btn danger" onClick={() => update((d) => ({ ...d, projects: d.projects.filter((x) => x.id !== p.id) }))}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function BoardsTab({
  db,
  userId,
  boards,
  sharedBoards,
  update,
}: {
  db: DB;
  userId: string;
  boards: Board[];
  sharedBoards: Board[];
  update: (fn: (d: DB) => DB) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BoardCategory>('personal');
  const [pick, setPick] = useState<Record<string, string>>({});
  const [inviteName, setInviteName] = useState<Record<string, string>>({});
  const [inviteErr, setInviteErr] = useState<Record<string, string>>({});

  const setBoards = (fn: (bs: Board[]) => Board[]) => update((d) => ({ ...d, boards: fn(d.boards) }));
  const usernameOf = (uid: string) => db.accounts.find((a) => a.id === uid)?.username ?? 'unknown';

  // Owner: permanently removes the board for everyone.
  const deleteBoard = (b: Board) => {
    if (!window.confirm(`Delete "${b.title}" permanently? Collaborators will lose access too.`)) return;
    setBoards((bs) => bs.filter((x) => x.id !== b.id));
  };

  // Collaborator: removes only this user from the board; the owner and other members keep it.
  const leaveBoard = (b: Board) => {
    if (!window.confirm(`Remove "${b.title}" from your dashboard? It stays available to the owner and other collaborators.`)) return;
    setBoards((bs) => bs.map((x) => (x.id === b.id ? { ...x, members: (x.members ?? []).filter((m) => m !== userId) } : x)));
  };

  const invite = (b: Board) => {
    const name = (inviteName[b.id] ?? '').trim().replace(/^@/, '').toLowerCase();
    const acc = db.accounts.find((a) => a.username === name);
    const setErr = (msg: string) => setInviteErr((e) => ({ ...e, [b.id]: msg }));
    if (!name) return setErr('Enter a username.');
    if (!acc) return setErr('No creator with that username.');
    if (acc.id === b.userId || (b.members ?? []).includes(acc.id)) return setErr('Already on this board.');
    setBoards((bs) => bs.map((x) => (x.id === b.id ? { ...x, members: [...(x.members ?? []), acc.id] } : x)));
    setInviteName((n) => ({ ...n, [b.id]: '' }));
    setErr('');
  };

  const removeMember = (b: Board, memberId: string) =>
    setBoards((bs) => bs.map((x) => (x.id === b.id ? { ...x, members: (x.members ?? []).filter((m) => m !== memberId) } : x)));

  const thumbs = (b: Board) => (
    <div className="board-thumbs">
      {b.items.map((it, i) => {
        const src = it.kind === 'image' ? it.src : db.projects.find((p) => p.id === it.projectId)?.cover;
        return src ? <img key={i} src={src} alt="" /> : null;
      })}
    </div>
  );

  const create = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBoards((bs) => [...bs, { id: uid('b'), userId, title: title.trim(), category, items: [] }]);
    setTitle('');
  };

  // Personal boards: own projects only. Community boards: any published project on WeCre8.
  const choicesFor = (b: Board) =>
    b.category === 'personal'
      ? db.projects.filter((p) => p.userId === userId)
      : db.projects.filter((p) => p.status === 'published' && p.visibility === 'public');

  const addProject = (b: Board) => {
    const pid = pick[b.id];
    if (!pid) return;
    setBoards((bs) => bs.map((x) => (x.id === b.id ? { ...x, items: [...x.items, { kind: 'project', projectId: pid }] } : x)));
  };

  const uploadImage = async (b: Board, e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const data = await readImage(f);
    if (data) setBoards((bs) => bs.map((x) => (x.id === b.id ? { ...x, items: [...x.items, { kind: 'image', src: data }] } : x)));
  };

  return (
    <>
      <form onSubmit={create} className="board-create">
        <input placeholder="Board name" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="seg" role="group" aria-label="Board category">
          <button type="button" className={category === 'personal' ? 'on' : ''} onClick={() => setCategory('personal')}>Personal</button>
          <button type="button" className={category === 'community' ? 'on' : ''} onClick={() => setCategory('community')}>Community</button>
        </div>
        <button className="btn" type="submit">Create board</button>
      </form>
      <p className="hint" style={{ margin: '4px 0 14px' }}>
        {category === 'personal'
          ? 'Personal: your own projects and standalone uploads.'
          : 'Community: your projects plus projects from other WeCre8 creators.'}
      </p>

      {boards.length === 0 && sharedBoards.length === 0 && <p className="hint">No boards yet.</p>}
      {boards.map((b) => (
        <div key={b.id} className="board-row">
          <div className="panel-head">
            <strong>{b.title}</strong>
            <span className="tag">{b.category === 'personal' ? 'Personal' : 'Community'}</span>
            <button className="mini-btn danger" style={{ marginLeft: 'auto' }} onClick={() => deleteBoard(b)}>Delete board</button>
          </div>
          <div className="add-row">
            <select value={pick[b.id] ?? ''} onChange={(e) => setPick({ ...pick, [b.id]: e.target.value })}>
              <option value="">{b.category === 'personal' ? 'Add one of your projects…' : 'Add a project…'}</option>
              {choicesFor(b).map((p) => <option key={p.id} value={p.id}>{p.title || 'Untitled'}</option>)}
            </select>
            <button className="plus-btn" type="button" onClick={() => addProject(b)} aria-label="Add project">+</button>
          </div>
          {b.category === 'personal' && (
            <label className="hint" style={{ display: 'block', margin: '6px 0' }}>
              Upload inspiration: <input type="file" accept={ACCEPTED_TYPES.join(',')} onChange={(e) => uploadImage(b, e)} />
            </label>
          )}
          <div className="board-members">
            <span className="hint">
              Collaborators: {(b.members ?? []).length === 0 ? 'none' : (b.members ?? []).map((m) => `@${usernameOf(m)}`).join(', ')}
            </span>
            {(b.members ?? []).map((m) => (
              <button key={m} className="mini-btn" style={{ marginLeft: 6 }} onClick={() => removeMember(b, m)}>
                Remove @{usernameOf(m)} ✕
              </button>
            ))}
            <div className="add-row" style={{ marginTop: 6 }}>
              <input
                placeholder="Invite by username"
                aria-label="Invite collaborator by username"
                value={inviteName[b.id] ?? ''}
                onChange={(e) => setInviteName({ ...inviteName, [b.id]: e.target.value })}
                onKeyDown={(e) => { if (e.key === 'Enter') invite(b); }}
              />
              <button className="mini-btn on" type="button" onClick={() => invite(b)}>Invite</button>
            </div>
            {inviteErr[b.id] && <p className="error" style={{ marginTop: 6 }}>{inviteErr[b.id]}</p>}
          </div>
          {thumbs(b)}
        </div>
      ))}

      {sharedBoards.length > 0 && <h3 style={{ margin: '24px 0 12px' }}>Shared with you</h3>}
      {sharedBoards.map((b) => (
        <div key={b.id} className="board-row">
          <div className="panel-head">
            <strong>{b.title}</strong>
            <span className="tag">Shared by @{usernameOf(b.userId)}</span>
            <button className="mini-btn danger" style={{ marginLeft: 'auto' }} onClick={() => leaveBoard(b)}>Leave board</button>
          </div>
          {thumbs(b)}
        </div>
      ))}
    </>
  );
}

function CollabsTab({ projects }: { projects: Project[] }) {
  if (projects.length === 0) return <p className="hint">No collaborations yet. Tag co-creators in a project's Settings.</p>;
  return (
    <div className="grid-3">
      {projects.map((p) => (
        <div className="collab-card" key={p.id}>
          <img src={p.cover} alt={p.title} />
          <div className="caption">
            <strong>{p.title}</strong>
            <div style={{ fontSize: 12 }}>{p.collaborators.join(' & ')}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
