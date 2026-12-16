import { useState, type KeyboardEvent } from 'react';
import { CATEGORIES, type Project, type Visibility } from '../store';

interface Props {
  project: Project;
  onSave: (patch: Partial<Project>) => void;
  onClose: () => void;
}

const MAX_TAGS = 10;
const MAX_CATEGORIES = 3;

export function ProjectSettingsModal({ project, onSave, onClose }: Props) {
  const [title, setTitle] = useState(project.title);
  const [tags, setTags] = useState<string[]>(project.tags);
  const [tagInput, setTagInput] = useState('');
  const [categories, setCategories] = useState<string[]>(project.categories);
  const [tools, setTools] = useState(project.tools.join(', '));
  const [visibility, setVisibility] = useState<Visibility | ''>(project.visibility);
  const [adult, setAdult] = useState(project.adult);
  const [description, setDescription] = useState(project.description);
  const [error, setError] = useState<string | null>(null);

  const addTag = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();
    const t = tagInput.trim().replace(/,$/, '');
    if (!t) return;
    if (tags.length >= MAX_TAGS) return;
    if (!tags.includes(t)) setTags([...tags, t]);
    setTagInput('');
  };

  const toggleCategory = (c: string) => {
    if (categories.includes(c)) setCategories(categories.filter((x) => x !== c));
    else if (categories.length < MAX_CATEGORIES) setCategories([...categories, c]);
  };

  const save = () => {
    if (!title.trim()) return setError('Title is required.');
    if (categories.length === 0) return setError('Choose at least one category.');
    if (!visibility) return setError('Visibility is required.');
    setError(null);
    onSave({
      title: title.trim(),
      tags,
      categories,
      tools: tools.split(',').map((s) => s.trim()).filter(Boolean),
      visibility,
      adult,
      description,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <div className="modal">
        <div className="modal-head">
          <h2 id="settings-title">Project Settings</h2>
          <button className="btn ghost" style={{ padding: '4px 10px' }} onClick={onClose}>✕</button>
        </div>

        <section className="modal-section">
          <h3>Project Information</h3>
          <div className="field">
            <label htmlFor="ps-title">Title (required)</label>
            <input id="ps-title" placeholder="Give your project a title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="field">
            <label htmlFor="ps-tags">Tags (limit of 10)</label>
            <div className="chip-input">
              {tags.map((t) => (
                <span className="chip on" key={t}>
                  {t}
                  <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} aria-label={`Remove ${t}`}>×</button>
                </span>
              ))}
              <input
                id="ps-tags"
                placeholder={tags.length >= MAX_TAGS ? 'Limit reached' : 'Type a keyword and press Enter'}
                value={tagInput}
                disabled={tags.length >= MAX_TAGS}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={addTag}
              />
            </div>
            <span className="hint">Add up to 10 keywords to help people discover your project</span>
          </div>

          <div className="field">
            <label>How Would You Categorize This Project? (required, up to 3)</label>
            <div className="search-row" style={{ margin: 0 }}>
              {CATEGORIES.map((c) => {
                const on = categories.includes(c);
                const disabled = !on && categories.length >= MAX_CATEGORIES;
                return (
                  <button type="button" key={c} className={`chip ${on ? 'on' : ''}`} disabled={disabled} onClick={() => toggleCategory(c)}>
                    {c}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <label htmlFor="ps-tools">Tools Used</label>
            <input id="ps-tools" value={tools} onChange={(e) => setTools(e.target.value)} />
            <span className="hint">What software, hardware, or materials did you use?</span>
          </div>
        </section>

        <section className="modal-section">
          <h3>Visibility (required)</h3>
          <div className="field">
            <select value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility | '')}>
              <option value="" disabled>Select visibility</option>
              <option value="public">Public: shown on portfolio and Explore</option>
              <option value="link">Link Only: anyone with the link</option>
              <option value="password">Password Protected</option>
            </select>
          </div>
          <label className="checkbox-row">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} />
            This project contains adult content
          </label>
        </section>

        <section className="modal-section">
          <h3>Additional Details</h3>
          <div className="field">
            <label htmlFor="ps-desc">Description</label>
            <textarea
              id="ps-desc"
              placeholder="Add a short description for your project"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </section>

        {error && <p className="error">{error}</p>}
        <div className="modal-foot">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn" onClick={save}>Save settings</button>
        </div>
      </div>
    </div>
  );
}
