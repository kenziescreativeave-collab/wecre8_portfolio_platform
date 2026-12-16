import { useState, type ChangeEvent, type CSSProperties, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ProjectSettingsModal } from '../components/ProjectSettingsModal';
import { Logo } from '../components/Logo';
import {
  readImage,
  readFile,
  uid,
  useStore,
  type Block,
  type Project,
} from '../store';

type BlockType = Block['type'];

// Uniform 22px stroke icons (currentColor) so all starter circles render identically.
const svgProps = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

const BLOCK_OPTIONS: { type: BlockType; label: string; icon: ReactNode }[] = [
  {
    type: 'image', label: 'Image',
    icon: (
      <svg {...svgProps}>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="10" r="1.8" />
        <path d="M21 16l-5-5-8 8" />
      </svg>
    ),
  },
  {
    type: 'text', label: 'Text',
    icon: (
      <svg {...svgProps}>
        <path d="M5 6V4h14v2M12 4v16M9 20h6" />
      </svg>
    ),
  },
  {
    type: 'video', label: 'Video & Audio',
    icon: (
      <svg {...svgProps}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M10 9.5v5l4-2.5z" />
      </svg>
    ),
  },
  {
    type: 'embed', label: 'Embed',
    icon: (
      <svg {...svgProps}>
        <path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16" />
      </svg>
    ),
  },
  {
    type: 'grid', label: 'Photo Grid',
    icon: (
      <svg {...svgProps}>
        <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
        <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
        <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
      </svg>
    ),
  },
];

function newBlock(type: BlockType): Block {
  const id = uid('blk');
  switch (type) {
    case 'image': return { id, type, src: '' };
    case 'text': return { id, type, text: '' };
    case 'video': return { id, type, url: '' };
    case 'embed': return { id, type, url: '' };
    case 'grid': return { id, type, images: [] };
  }
}

export default function ProjectBuilder() {
  const { id = '' } = useParams();
  const { db, session, update } = useStore();
  const nav = useNavigate();
  const [showSettings, setShowSettings] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const project = db.projects.find((p) => p.id === id);
  if (!session) return <Navigate to="/login" replace />;
  if (!project || project.userId !== session.userId) return <Navigate to="/dashboard" replace />;

  const accent = db.profiles.find((p) => p.userId === session.userId)?.accent ?? '#0D9488';
  const patch = (p: Partial<Project>) =>
    update((d) => ({ ...d, projects: d.projects.map((x) => (x.id === project.id ? { ...x, ...p } : x)) }));

  const setBlocks = (fn: (bs: Block[]) => Block[]) => patch({ blocks: fn(project.blocks) });
  const addBlock = (type: BlockType) => setBlocks((bs) => [...bs, newBlock(type)]);
  const updateBlock = (bid: string, p: Partial<Block>) =>
    setBlocks((bs) => bs.map((b) => (b.id === bid ? ({ ...b, ...p } as Block) : b)));
  const removeBlock = (bid: string) => setBlocks((bs) => bs.filter((b) => b.id !== bid));
  const moveBlock = (bid: string, dir: -1 | 1) =>
    setBlocks((bs) => {
      const i = bs.findIndex((b) => b.id === bid);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= bs.length) return bs;
      const copy = [...bs];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  const saveDraft = () => {
    patch({ status: 'draft' });
    setNotice('Draft saved.');
  };

  const publish = () => {
    const problems: string[] = [];
    if (!project.title.trim()) problems.push('Add a title in Settings.');
    if (project.categories.length === 0) problems.push('Choose a category in Settings.');
    if (!project.visibility) problems.push('Choose a visibility in Settings.');
    if (project.blocks.length === 0) problems.push('Add at least one block.');
    if (problems.length) return setNotice(problems.join(' '));
    patch({ status: 'published', cover: project.cover || firstImage(project) });
    nav('/dashboard');
  };

  const onCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const data = await readImage(f);
    if (data) patch({ cover: data });
  };

  const onAttach = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    const added = [];
    for (const f of files) {
      if (f.size > 50 * 1024 * 1024) {
        alert(`${f.name} is larger than 50MB.`);
        continue;
      }
      added.push({ name: f.name, src: await readFile(f) });
    }
    patch({ attachments: [...project.attachments, ...added] });
    e.target.value = '';
  };

  return (
    <div style={{ ['--accent' as string]: accent, minHeight: '100vh', background: '#f8f8f8' } as CSSProperties}>
      <header className="builder-top">
        <div className="builder-top-left">
          <Link className="round-btn" to="/dashboard" aria-label="Back to dashboard">‹</Link>
          <Logo color="#0D9488" height={34} />
        </div>
        <div className="builder-top-right">
          <button className="btn ghost" onClick={saveDraft}>Save as Draft</button>
          <button className="btn" onClick={publish}>Publish</button>
        </div>
      </header>

      {notice && <div className="notice" onClick={() => setNotice(null)}>{notice}</div>}

      <div className="builder">
        <main className="canvas">
          {project.blocks.length === 0 ? (
            <div className="starter">
              <h2>Start building your project:</h2>
              <div className="starter-grid">
                {BLOCK_OPTIONS.map((o) => (
                  <button key={o.type} className="starter-item" onClick={() => addBlock(o.type)}>
                    <span className="starter-circle">{o.icon}</span>
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="block-list">
              {project.blocks.map((b, i) => (
                <div className="block" key={b.id}>
                  <div className="block-tools">
                    <span className="hint">{BLOCK_OPTIONS.find((o) => o.type === b.type)?.label}</span>
                    <span>
                      <button className="icon-btn" onClick={() => moveBlock(b.id, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                      <button className="icon-btn" onClick={() => moveBlock(b.id, 1)} disabled={i === project.blocks.length - 1} aria-label="Move down">↓</button>
                      <button className="icon-btn danger" onClick={() => removeBlock(b.id)} aria-label="Remove block">✕</button>
                    </span>
                  </div>
                  <BlockEditor block={b} onChange={(p) => updateBlock(b.id, p)} />
                </div>
              ))}
            </div>
          )}
        </main>

        <aside className="builder-side">
          <section className="side-card">
            <div className="side-head">Add Content</div>
            <div className="add-grid">
              {BLOCK_OPTIONS.map((o) => (
                <button key={o.type} className="add-tile" onClick={() => addBlock(o.type)}>
                  <span>{o.icon}</span>
                  {o.label}
                </button>
              ))}
            </div>
          </section>

          <section className="side-card">
            <div className="side-head">Edit Project</div>
            <div className="side-body">
              <button className="btn ghost wide" onClick={() => setShowSettings(true)}>⚙ Settings</button>

              <div className="field" style={{ marginTop: 14 }}>
                <label>Custom Button</label>
                <input
                  placeholder="Button label"
                  value={project.cta.label}
                  onChange={(e) => patch({ cta: { ...project.cta, label: e.target.value } })}
                />
                <input
                  placeholder="https://…"
                  value={project.cta.url}
                  onChange={(e) => patch({ cta: { ...project.cta, url: e.target.value } })}
                />
                <span className="hint">Customize the call to action on your project</span>
              </div>

              <div className="field">
                <label>Cover thumbnail</label>
                <input type="file" accept="image/jpeg,image/png,image/gif" onChange={onCover} />
              </div>
            </div>
          </section>

          <section className="side-card">
            <div className="side-head">Attach Assets</div>
            <div className="side-body">
              <label className="btn ghost wide attach-btn">
                📎 Attach Assets
                <input type="file" multiple onChange={onAttach} hidden />
              </label>
              <span className="hint">Add files like fonts, illustrations, photos, zips, or templates as free or paid downloads.</span>
              {project.attachments.map((a, i) => (
                <div className="list-row" key={i}>
                  <a href={a.src} download={a.name}>{a.name}</a>
                  <button className="icon-btn danger" onClick={() => patch({ attachments: project.attachments.filter((_, j) => j !== i) })} aria-label="Remove attachment">✕</button>
                </div>
              ))}
            </div>
          </section>

          <section className="side-card">
            <div className="side-head">Advanced Project Settings</div>
            <div className="side-body">
              <div className="field">
                <label>Schedule Publish</label>
                <input type="datetime-local" value={project.publishAt} onChange={(e) => patch({ publishAt: e.target.value })} />
                <span className="hint">Set a date and time to publish</span>
              </div>
              <div className="field">
                <label>Password Protection</label>
                <input
                  type="password"
                  placeholder="Grant access with a password"
                  value={project.password}
                  onChange={(e) => patch({ password: e.target.value, visibility: e.target.value ? 'password' : project.visibility === 'password' ? 'public' : project.visibility })}
                />
              </div>
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={project.visibility === 'link'}
                  onChange={(e) => patch({ visibility: e.target.checked ? 'link' : 'public' })}
                />
                Link Only: set an exclusive link
              </label>
            </div>
          </section>
        </aside>
      </div>

      {showSettings && (
        <ProjectSettingsModal project={project} onSave={patch} onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}

function firstImage(p: Project): string {
  for (const b of p.blocks) {
    if (b.type === 'image' && b.src) return b.src;
    if (b.type === 'grid' && b.images[0]) return b.images[0];
  }
  return '';
}

function BlockEditor({ block, onChange }: { block: Block; onChange: (p: Partial<Block>) => void }) {
  switch (block.type) {
    case 'image':
      return (
        <div>
          {block.src && <img src={block.src} alt="" style={{ width: '100%', display: 'block' }} />}
          <input type="file" accept="image/jpeg,image/png,image/gif" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) { const d = await readImage(f); if (d) onChange({ src: d } as Partial<Block>); }
          }} />
        </div>
      );
    case 'text':
      return (
        <textarea
          className="block-text"
          placeholder="Write something about this part of the project"
          value={block.text}
          onChange={(e) => onChange({ text: e.target.value } as Partial<Block>)}
        />
      );
    case 'video':
      return (
        <div className="field">
          <input placeholder="Paste a YouTube, Vimeo, SoundCloud, or direct video/audio link" value={block.url}
            onChange={(e) => onChange({ url: e.target.value } as Partial<Block>)} />
          {block.url && <span className="hint">Preview will load from the link.</span>}
        </div>
      );
    case 'embed':
      return (
        <div className="field">
          <input placeholder="Paste an https:// embed link" value={block.url}
            onChange={(e) => onChange({ url: e.target.value } as Partial<Block>)} />
          {block.url.startsWith('https://') && (
            <iframe title="embed" src={block.url} sandbox="allow-scripts allow-same-origin" style={{ width: '100%', height: 320, border: 0 }} />
          )}
        </div>
      );
    case 'grid':
      return (
        <div>
          <div className="grid-preview">
            {block.images.map((src, i) => <img key={i} src={src} alt="" />)}
          </div>
          <input type="file" multiple accept="image/jpeg,image/png,image/gif" onChange={async (e) => {
            const out: string[] = [];
            for (const f of Array.from(e.target.files ?? [])) {
              const d = await readImage(f);
              if (d) out.push(d);
            }
            onChange({ images: [...block.images, ...out] } as Partial<Block>);
          }} />
        </div>
      );
  }
}
