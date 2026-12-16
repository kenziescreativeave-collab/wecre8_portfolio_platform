import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { TopNav } from '../components/TopNav';
import { useStore } from '../store';

// Account settings: the only place the display name can be changed.
export default function Settings() {
  const { db, session, update } = useStore();
  const userId = session!.userId;
  const account = db.accounts.find((a) => a.id === userId)!;
  const profile = db.profiles.find((p) => p.userId === userId)!;
  const [name, setName] = useState(profile.displayName);
  const [saved, setSaved] = useState(false);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    update((d) => ({ ...d, profiles: d.profiles.map((p) => (p.userId === userId ? { ...p, displayName: clean } : p)) }));
    setSaved(true);
  };

  return (
    <div>
      <TopNav />
      <div className="container" style={{ maxWidth: 560, padding: '32px 24px 60px' }}>
        <Link to="/dashboard" className="back-link">‹ Back to dashboard</Link>
        <h1 className="settings-title">Account Settings</h1>

        <form className="panel" onSubmit={save}>
          <div className="field">
            <label htmlFor="display-name">Display name</label>
            <input
              id="display-name"
              value={name}
              onChange={(e) => { setName(e.target.value); setSaved(false); }}
              maxLength={60}
            />
          </div>
          <div className="field">
            <label>Username</label>
            <input value={account.username} disabled />
            <span className="hint">Your public page: /{account.username}</span>
          </div>
          <div className="field">
            <label>Email</label>
            <input value={account.email} disabled />
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button className="btn" type="submit" disabled={!name.trim()}>Save</button>
            {saved && <span className="hint">Saved.</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
