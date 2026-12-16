import { Fragment, useState, type ChangeEvent, type CSSProperties, type ReactNode } from 'react';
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

  // Functional updates so async uploads never overwrite edits made while a file was reading.
  const setBlocks = (fn: (bs: Block[]) => Block[]) =>
    update((d) => ({ ...d, projects: d.projects.map((x) => (x.id === project.id ? { ...x, blocks: fn(x.blocks) } : x)) }));
  const addBlock = (type: BlockType) => setBlocks((bs) => [...bs, newBlock(type)]);
  const insertBlock = (index: number, type: BlockType) =>
    setBlocks((bs) => [...bs.slice(0, index), newBlock(type), ...bs.slice(index)]);
  const updateBlock = (bid: string, p: Partial<Block>) =>
    setBlocks((bs) => bs.map((b) => (b.id === bid ? ({ ...b, ...p } as Block) : b)));

  // Files go straight into blocks: one image block per file, or one grid block for a photo grid.
  const onMediaFiles = async (type: 'image' | 'grid', files: File[], index: number) => {
    const srcs: string[] = [];
    for (const f of files) {
      const d = await readImage(f);
      if (d) srcs.push(d);
    }
    if (srcs.length === 0) return;
    const added: Block[] = type === 'grid'
      ? [{ id: uid('blk'), type: 'grid', images: srcs }]
      : srcs.map((src) => ({ id: uid('blk'), type: 'image' as const, src }));
    setBlocks((bs) => [...bs.slice(0, index), ...added, ...bs.slice(index)]);
  };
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
        <main
          className={`canvas ${project.blocks.length ? 'has-blocks' : ''}`}
          onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }}
          onDrop={(e) => {
            const files = Array.from(e.dataTransfer.files).filter((f) => ACCEPTED_IMG.includes(f.type));
            if (files.length === 0) return;
            e.preventDefault();
            onMediaFiles('image', files, project.blocks.length);
          }}
        >
          {project.blocks.length === 0 ? (
            <div className="starter">
              <h2>Start building your project:</h2>
              <div className="starter-grid">
                {BLOCK_OPTIONS.map((o) =>
                  o.type === 'image' || o.type === 'grid' ? (
                    <MediaPick key={o.type} type={o.type} className="starter-item" onFiles={(t, fs) => onMediaFiles(t, fs, 0)}>
                      <span className="starter-circle">{o.icon}</span>
                      {o.label}
                    </MediaPick>
                  ) : (
                    <button key={o.type} className="starter-item" onClick={() => addBlock(o.type)}>
                      <span className="starter-circle">{o.icon}</span>
                      {o.label}
                    </button>
                  ),
                )}
              </div>
            </div>
          ) : (
            <div className="block-list">
              <Seam index={0} onAdd={(t) => insertBlock(0, t)} onFiles={(t, fs) => onMediaFiles(t, fs, 0)} />
              {project.blocks.map((b, i) => (
                <Fragment key={b.id}>
                  <BlockFrame
                    index={i}
                    total={project.blocks.length}
                    onMove={(dir) => moveBlock(b.id, dir)}
                    onRemove={() => removeBlock(b.id)}
                  >
                    <BlockEditor block={b} onChange={(p) => updateBlock(b.id, p)} />
                  </BlockFrame>
                  <Seam index={i + 1} onAdd={(t) => insertBlock(i + 1, t)} onFiles={(t, fs) => onMediaFiles(t, fs, i + 1)} />
                </Fragment>
              ))}
            </div>
          )}
        </main>

        <aside className="builder-side">
          <section className="side-card">
            <div className="side-head">Add Content</div>
            <div className="add-grid">
              {BLOCK_OPTIONS.map((o) =>
                o.type === 'image' || o.type === 'grid' ? (
                  <MediaPick key={o.type} type={o.type} className="add-tile" onFiles={(t, fs) => onMediaFiles(t, fs, project.blocks.length)}>
                    <span>{o.icon}</span>
                    {o.label}
                  </MediaPick>
                ) : (
                  <button key={o.type} className="add-tile" onClick={() => addBlock(o.type)}>
                    <span>{o.icon}</span>
                    {o.label}
                  </button>
                ),
              )}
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

const ACCEPTED_IMG = ['image/jpeg', 'image/png', 'image/gif'];

// Label that opens the native picker directly. The file input is hidden, so no "Choose File" bar shows.
function MediaPick({
  type,
  className,
  title,
  children,
  onFiles,
}: {
  type: 'image' | 'grid';
  className: string;
  title?: string;
  children: ReactNode;
  onFiles: (type: 'image' | 'grid', files: File[]) => void;
}) {
  return (
    <label className={className} title={title}>
      {children}
      <input
        type="file"
        accept={ACCEPTED_IMG.join(',')}
        multiple={type === 'grid'}
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          if (files.length) onFiles(type, files);
        }}
      />
    </label>
  );
}

// Thin seam between blocks. Shows an accent line and a centered + on hover; zero layout height.
function Seam({
  index,
  onAdd,
  onFiles,
}: {
  index: number;
  onAdd: (type: BlockType) => void;
  onFiles: (type: 'image' | 'grid', files: File[]) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`seam ${open ? 'open' : ''}`} data-seam={index}>
      <span className="seam-line" />
      <button type="button" className="seam-plus" aria-label="Insert block here" onClick={() => setOpen(!open)}>+</button>
      {open && (
        <div className="seam-menu" role="menu">
          {BLOCK_OPTIONS.map((o) =>
            o.type === 'image' || o.type === 'grid' ? (
              <MediaPick key={o.type} type={o.type} className="seam-opt" onFiles={(t, fs) => { setOpen(false); onFiles(t, fs); }}>
                {o.label}
              </MediaPick>
            ) : (
              <button key={o.type} type="button" className="seam-opt" onClick={() => { setOpen(false); onAdd(o.type); }}>
                {o.label}
              </button>
            ),
          )}
        </div>
      )}
    </div>
  );
}

// Wraps every block. Controls only appear while hovering the block.
function BlockFrame({
  index,
  total,
  onMove,
  onRemove,
  children,
}: {
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  children: ReactNode;
}) {
  return (
    <div className="blk">
      {children}
      <div className="blk-ctl" role="toolbar" aria-label="Block controls">
        <button type="button" className="ctl" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Move up">↑</button>
        <button type="button" className="ctl" onClick={() => onMove(1)} disabled={index === total - 1} aria-label="Move down">↓</button>
        <button type="button" className="ctl danger" onClick={onRemove} aria-label="Delete block">✕</button>
      </div>
    </div>
  );
}

function BlockEditor({ block, onChange }: { block: Block; onChange: (p: Partial<Block>) => void }) {
  switch (block.type) {
    case 'image':
      if (!block.src) {
        return (
          <MediaPick type="image" className="media-drop" onFiles={async (_t, fs) => {
            const d = await readImage(fs[0]);
            if (d) onChange({ src: d } as Partial<Block>);
          }}>
            <span className="media-drop-icon">{BLOCK_OPTIONS[0].icon}</span>
            <span>Click or drop an image</span>
          </MediaPick>
        );
      }
      return (
        <div className="blk-media">
          <img src={block.src} alt="" />
          <MediaPick type="image" className="ctl wide-ctl" title="Replace image" onFiles={async (_t, fs) => {
            const d = await readImage(fs[0]);
            if (d) onChange({ src: d } as Partial<Block>);
          }}>
            Replace
          </MediaPick>
        </div>
      );
    case 'text':
      return (
        <textarea
          className="blk-text"
          placeholder="Write something about this part of the project"
          value={block.text}
          onChange={(e) => onChange({ text: e.target.value } as Partial<Block>)}
        />
      );
    case 'video':
      return (
        <div className="blk-embed">
          <input placeholder="Paste a YouTube, Vimeo, SoundCloud, or direct video/audio link" value={block.url}
            onChange={(e) => onChange({ url: e.target.value } as Partial<Block>)} />
          {block.url && <span className="hint">Preview will load from the link.</span>}
        </div>
      );
    case 'embed':
      return (
        <div className="blk-embed">
          <input placeholder="Paste an https:// embed link" value={block.url}
            onChange={(e) => onChange({ url: e.target.value } as Partial<Block>)} />
          {block.url.startsWith('https://') && (
            <iframe title="embed" src={block.url} sandbox="allow-scripts allow-same-origin" style={{ width: '100%', height: 320, border: 0 }} />
          )}
        </div>
      );
    case 'grid':
      if (block.images.length === 0) {
        return (
          <MediaPick type="grid" className="media-drop" onFiles={async (_t, fs) => {
            const out: string[] = [];
            for (const f of fs) {
              const d = await readImage(f);
              if (d) out.push(d);
            }
            onChange({ images: out } as Partial<Block>);
          }}>
            <span className="media-drop-icon">{BLOCK_OPTIONS[4].icon}</span>
            <span>Click or drop photos</span>
          </MediaPick>
        );
      }
      return (
        <div className="blk-grid-wrap">
          <div className="blk-grid">
            {block.images.map((src, i) => <img key={i} src={src} alt="" />)}
          </div>
          <MediaPick type="grid" className="ctl wide-ctl" title="Add photos" onFiles={async (_t, fs) => {
            const out: string[] = [];
            for (const f of fs) {
              const d = await readImage(f);
              if (d) out.push(d);
            }
            onChange({ images: [...block.images, ...out] } as Partial<Block>);
          }}>
            Add photos
          </MediaPick>
        </div>
      );
  }
}
