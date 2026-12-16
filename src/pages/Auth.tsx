import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { useStore } from '../store';

export default function Auth({ mode }: { mode: 'login' | 'signup' }) {
  const { signIn, signUp } = useStore();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const err = mode === 'login' ? await signIn(email, password) : await signUp(email, password, username);
    setBusy(false);
    if (err) setError(err);
    else nav('/dashboard');
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div style={{ color: 'var(--accent)', marginBottom: 14 }}>
          <Logo color="#0D9488" height={48} />
        </div>
        <h1>{mode === 'login' ? 'Log in' : 'Create your portfolio'}</h1>
        <form onSubmit={submit}>
          {mode === 'signup' && (
            <div className="field">
              <label htmlFor="username">Username (wecr8.app/username)</label>
              <input id="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>
          )}
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          {error && <p className="error">{error}</p>}
          <button className="btn" type="submit" disabled={busy} style={{ width: '100%' }}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Sign up free'}
          </button>
        </form>
        <p className="hint" style={{ marginTop: 16 }}>
          {mode === 'login' ? (
            <>
              No account? <Link to="/signup">Sign up free</Link>
            </>
          ) : (
            <>
              Already have one? <Link to="/login">Log in</Link>
            </>
          )}
        </p>
        {mode === 'login' && (
          <p className="hint">Demo: jane@wecr8.demo / wecr8demo</p>
        )}
      </div>
    </div>
  );
}
