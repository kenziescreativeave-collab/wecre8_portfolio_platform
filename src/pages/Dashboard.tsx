import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import {
  ACCEPTED_TYPES,
  MAX_UPLOAD_BYTES,
  readFile,
  useStore,
  type Availability,
  type Board,
  type Project,
  type Slice,
  type Profile,
} from '../store';

const AVAILABILITY: Availability[] = ['Taking Clients', 'Open to Collab', 'Not Available'];
const CATEGORIES = ['Graphic Design', 'Photography', 'Hair & Beauty', 'Fashion & Art'];

async function readImage(file: File): Promise<string | null> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    alert(`${file.name}: only JPEG, PNG and GIF are supported.`);
    return null;
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    alert(`${file.name}: files must be 50MB or smaller.`);
    return null;
  }
  return readFile(file);
}

export default function Dashboard() {
  const { db, session, update, signOut } = useStore();
  const userId = session!.userId;
  const account = db.accounts.find((a) => a.id === userId)!;
  const profile = db.profiles.find((p) => p.userId === userId)!;
  const projects = db.projects.filter((p) => p.userId === userId);
  const boards = db.boards.filter((b) => b.userId === userId);

  const setProfile = (patch: Partial<Profile>) =>
    update((d) => ({
      ...d,
      profiles: d.profiles.map((p) => (p.userId === userId ? { ...p, ...patch } : p)),
    }));

  const onImage = (key: 'avatar' | 'banner' | 'logo') => async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const data = await readImage(f);
    if (data) setProfile({ [key]: data } as Partial<Profile>);
  };

  return (
    <div>
      <nav className="nav">
        <Link to="/"><Logo color="#0D9488" height={36} /></Link>
        <div className="links">
          <Link to={`/${account.username}`}>MY PORTFOLIO</Link>
          <Link to="/explore">EXPLORE</Link>
          <button className="btn ghost" style={{ padding: '6px 12px' }} onClick={signOut}>Log out</button>
        </div>
      </nav>

      <div className="dash">
        <h1 style={{ margin: '8px 0 16px' }}>Hi, {profile.displayName}</h1>

        <div className="stats">
          <Stat label="Profile views" value={profile.analytics.profileViews} />
          <Stat label="Project views" value={profile.analytics.projectViews} />
          <Stat label="'Book Me' clicks" value={profile.analytics.ctaClicks} />
          <Stat label="Board saves" value={profile.analytics.boardSaves} />
        </div>

        <div className="two-col">
          <ProfileEditor profile={profile} setProfile={setProfile} onImage={onImage} username={account.username} />

          <div>
            <ProjectManager
              projects={projects}
              userId={userId}
              onChange={(fn) => update((d) => ({ ...d, projects: fn(d.projects) }))}
            />
            <BoardManager
              boards={boards}
              projects={projects}
              userId={userId}
              onChange={(fn) => update((d) => ({ ...d, boards: fn(d.boards) }))}
            />
          </div>
        </div>
        <p className="hint" style={{ marginTop: 10 }}>
          Public URL: <Link to={`/${account.username}`}>/{account.username}</Link>
        </p>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="stat">
      <span className="hint">{label}</span>
      <b>{value.toLocaleString()}</b>
    </div>
  );
}

function ProfileEditor({
  profile,
  setProfile,
  onImage,
  username,
}: {
  profile: Profile;
  setProfile: (p: Partial<Profile>) => void;
  onImage: (k: 'avatar' | 'banner' | 'logo') => (e: ChangeEvent<HTMLInputElement>) => void;
  username: string;
}) {
  const [toolName, setToolName] = useState('');
  const [toolIcon, setToolIcon] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkUrl, setLinkUrl] = useState('');

  const addTool = async (e: FormEvent) => {
    e.preventDefault();
    if (!toolName.trim()) return;
    setProfile({ tools: [...profile.tools, { name: toolName.trim(), icon: toolIcon }] });
    setToolName('');
    setToolIcon('');
  };

  const addLink = (e: FormEvent) => {
    e.preventDefault();
    if (!linkLabel.trim() || !linkUrl.trim() || profile.links.length >= 10) return;
    setProfile({ links: [...profile.links, { label: linkLabel.trim(), url: linkUrl.trim() }] });
    setLinkLabel('');
    setLinkUrl('');
  };

  return (
    <div className="panel">
      <h2>Profile & Appearance</h2>
      <div className="field">
        <label>Display name</label>
        <input value={profile.displayName} onChange={(e) => setProfile({ displayName: e.target.value })} />
      </div>
      <div className="field">
        <label>Title / specialties (separate with |)</label>
        <input value={profile.title} onChange={(e) => setProfile({ title: e.target.value })} placeholder="Brand Design | Clothing Mockups" />
      </div>
      <div className="field">
        <label>Location</label>
        <input value={profile.location} onChange={(e) => setProfile({ location: e.target.value })} />
      </div>
      <div className="field">
        <label>Availability</label>
        <select value={profile.availability} onChange={(e) => setProfile({ availability: e.target.value as Availability })}>
          {AVAILABILITY.map((a) => <option key={a}>{a}</option>)}
        </select>
      </div>
      <div className="two-col" style={{ gap: 10 }}>
        <div className="field">
          <label>CTA button label</label>
          <input value={profile.ctaLabel} onChange={(e) => setProfile({ ctaLabel: e.target.value })} placeholder="Book Me" />
        </div>
        <div className="field">
          <label>CTA link (mailto: or https:)</label>
          <input value={profile.ctaUrl} onChange={(e) => setProfile({ ctaUrl: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label>Accent color (buttons, tab underlines, links)</label>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <input className="swatch" type="color" value={profile.accent} onChange={(e) => setProfile({ accent: e.target.value })} />
          <span className="hint">{profile.accent}</span>
        </div>
      </div>
      <div className="field">
        <label>About me</label>
        <textarea value={profile.about} onChange={(e) => setProfile({ about: e.target.value })} />
      </div>
      <div className="field">
        <label>Pinterest URL</label>
        <input value={profile.socials.pinterest ?? ''} onChange={(e) => setProfile({ socials: { ...profile.socials, pinterest: e.target.value } })} />
      </div>
      <div className="field">
        <label>Instagram URL</label>
        <input value={profile.socials.instagram ?? ''} onChange={(e) => setProfile({ socials: { ...profile.socials, instagram: e.target.value } })} />
      </div>

      <div className="field">
        <label>Profile photo</label>
        <input type="file" accept="image/*" onChange={onImage('avatar')} />
      </div>
      <div className="field">
        <label>Cover banner (wide image)</label>
        <input type="file" accept="image/*" onChange={onImage('banner')} />
      </div>
      <div className="field">
        <label>Studio / personal logo (optional)</label>
        <input type="file" accept="image/*" onChange={onImage('logo')} />
      </div>

      <h4>Custom links ({profile.links.length}/10)</h4>
      <form onSubmit={addLink} className="two-col" style={{ gap: 8 }}>
        <input placeholder="Label" value={linkLabel} onChange={(e) => setLinkLabel(e.target.value)} />
        <input placeholder="https://…" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} />
        <button className="btn ghost" type="submit" style={{ gridColumn: '1 / -1' }}>Add link</button>
      </form>
      {profile.links.map((l, i) => (
        <div className="list-row" key={i}>
          <span>{l.label}</span>
          <button className="btn danger" style={{ padding: '4px 10px' }} onClick={() => setProfile({ links: profile.links.filter((_, j) => j !== i) })}>Remove</button>
        </div>
      ))}

      <h4 style={{ marginTop: 18 }}>Tools used</h4>
      <form onSubmit={addTool} className="two-col" style={{ gap: 8 }}>
        <input placeholder="Tool name (e.g. Photoshop)" value={toolName} onChange={(e) => setToolName(e.target.value)} />
        <input placeholder="Icon URL (optional)" value={toolIcon} onChange={(e) => setToolIcon(e.target.value)} />
        <button className="btn ghost" type="submit" style={{ gridColumn: '1 / -1' }}>Add tool</button>
      </form>
      {profile.tools.map((t, i) => (
        <div className="list-row" key={i}>
          <span>{t.name}</span>
          <button className="btn danger" style={{ padding: '4px 10px' }} onClick={() => setProfile({ tools: profile.tools.filter((_, j) => j !== i) })}>Remove</button>
        </div>
      ))}
      <p className="hint" style={{ marginTop: 12 }}>Public page: /{username}</p>
    </div>
  );
}

function ProjectManager({
  projects,
  userId,
  onChange,
}: {
  projects: Project[];
  userId: string;
  onChange: (fn: (ps: Project[]) => Project[]) => void;
}) {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [cats, setCats] = useState<string[]>([]);
  const [tools, setTools] = useState('');
  const [collabs, setCollabs] = useState('');
  const [cover, setCover] = useState<string>('');
  const [slices, setSlices] = useState<Slice[]>([]);

  const onCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) setCover((await readImage(f)) ?? '');
  };

  const onSlices = async (e: ChangeEvent<HTMLInputElement>) => {
    const out: Slice[] = [];
    for (const f of Array.from(e.target.files ?? [])) {
      const data = await readImage(f);
      if (data) out.push({ src: data, type: f.type as Slice['type'] });
    }
    setSlices(out);
  };

  const create = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || slices.length === 0) {
      alert('Add a title and at least one case-study slice.');
      return;
    }
    const project: Project = {
      id: 'p_' + crypto.randomUUID().slice(0, 8),
      userId,
      title: title.trim(),
      categories: cats,
      description: desc,
      cover: cover || slices[0].src,
      slices,
      tools: tools.split(',').map((s) => s.trim()).filter(Boolean),
      collaborators: collabs.split(',').map((s) => s.trim()).filter(Boolean),
      pinned: false,
      views: 0,
      likes: 0,
      createdAt: new Date().toISOString(),
    };
    onChange((ps) => [project, ...ps]);
    setTitle(''); setDesc(''); setCats([]); setTools(''); setCollabs(''); setCover(''); setSlices([]);
  };

  return (
    <div className="panel">
      <h2>Projects & Case Studies</h2>
      <form onSubmit={create}>
        <div className="field"><label>Title</label><input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="field"><label>Description</label><textarea value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
        <div className="search-row" style={{ margin: '0 0 12px' }}>
          {CATEGORIES.map((c) => (
            <button type="button" key={c} className={`chip ${cats.includes(c) ? 'on' : ''}`}
              onClick={() => setCats((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]))}>{c}</button>
          ))}
        </div>
        <div className="field"><label>Tools (comma separated)</label><input value={tools} onChange={(e) => setTools(e.target.value)} /></div>
        <div className="field"><label>Collaborators (comma separated)</label><input value={collabs} onChange={(e) => setCollabs(e.target.value)} /></div>
        <div className="field">
          <label>Cover thumbnail (optional, defaults to first slice)</label>
          <input type="file" accept={ACCEPTED_TYPES.join(',')} onChange={onCover} />
          {cover && <img className="preview" src={cover} alt="cover preview" />}
        </div>
        <div className="field">
          <label>Case study slices (1400px wide, stacked in order; JPEG/PNG/GIF, max 50MB)</label>
          <input type="file" multiple accept={ACCEPTED_TYPES.join(',')} onChange={onSlices} />
          <span className="hint">{slices.length} slice(s) ready</span>
        </div>
        <button className="btn" type="submit">Publish project</button>
      </form>

      <h4 style={{ marginTop: 18 }}>Your projects</h4>
      {projects.map((p) => (
        <div className="list-row" key={p.id}>
          <img src={p.cover} alt="" />
          <div style={{ flex: 1 }}>
            <strong>{p.title}</strong>
            <div className="hint">{p.views} views</div>
          </div>
          <button className="btn ghost" style={{ padding: '4px 10px' }}
            onClick={() => onChange((ps) => ps.map((x) => (x.id === p.id ? { ...x, pinned: !x.pinned } : x)))}>
            {p.pinned ? 'Unpin' : 'Pin'}
          </button>
          <button className="btn danger" style={{ padding: '4px 10px' }}
            onClick={() => onChange((ps) => ps.filter((x) => x.id !== p.id))}>Delete</button>
        </div>
      ))}
    </div>
  );
}

function BoardManager({
  boards,
  projects,
  userId,
  onChange,
}: {
  boards: Board[];
  projects: Project[];
  userId: string;
  onChange: (fn: (bs: Board[]) => Board[]) => void;
}) {
  const [title, setTitle] = useState('');
  const [pick, setPick] = useState<Record<string, string>>({});

  const create = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onChange((bs) => [...bs, { id: 'b_' + crypto.randomUUID().slice(0, 8), userId, title: title.trim(), items: [] }]);
    setTitle('');
  };

  const addProject = (boardId: string) => {
    const pid = pick[boardId];
    if (!pid) return;
    onChange((bs) => bs.map((b) => (b.id === boardId ? { ...b, items: [...b.items, { kind: 'project', projectId: pid }] } : b)));
  };

  const uploadImage = async (boardId: string, e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const data = await readImage(f);
    if (!data) return;
    onChange((bs) => bs.map((b) => (b.id === boardId ? { ...b, items: [...b.items, { kind: 'image', src: data }] } : b)));
  };

  return (
    <div className="panel">
      <h2>Boards</h2>
      <form onSubmit={create} style={{ display: 'flex', gap: 8 }}>
        <input placeholder="New board name" value={title} onChange={(e) => setTitle(e.target.value)} style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid var(--line)' }} />
        <button className="btn" type="submit">Create</button>
      </form>

      {boards.map((b) => (
        <div key={b.id} style={{ marginTop: 16, borderTop: '1px solid var(--line)', paddingTop: 12 }}>
          <strong>{b.title}</strong> <span className="hint">({b.items.length} items)</span>
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <select value={pick[b.id] ?? ''} onChange={(e) => setPick({ ...pick, [b.id]: e.target.value })} style={{ padding: 8, borderRadius: 8, flex: 1 }}>
              <option value="">Add existing project…</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
            <button className="btn ghost" type="button" onClick={() => addProject(b.id)}>Add</button>
          </div>
          <div style={{ marginTop: 8 }}>
            <label className="hint">Or upload inspiration: </label>
            <input type="file" accept={ACCEPTED_TYPES.join(',')} onChange={(e) => uploadImage(b.id, e)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginTop: 8 }}>
            {b.items.map((it, i) => {
              const src = it.kind === 'image' ? it.src : projects.find((p) => p.id === it.projectId)?.cover;
              return src ? <img key={i} src={src} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 6 }} /> : null;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
