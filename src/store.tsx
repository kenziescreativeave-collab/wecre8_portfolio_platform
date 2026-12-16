import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Availability = 'Taking Clients' | 'Open to Collab' | 'Not Available';
export type Visibility = 'public' | 'link' | 'password';
export type BoardCategory = 'personal' | 'community';
export type PortfolioTheme = 'light' | 'dark';

export interface Account {
  id: string;
  email: string;
  passwordHash: string;
  username: string;
}

export interface Labeled {
  label: string;
  url: string;
}

export interface Analytics {
  profileViews: number;
  projectViews: number;
  ctaClicks: number;
  boardSaves: number;
}

export interface Profile {
  userId: string;
  displayName: string;
  title: string;
  location: string;
  availability: Availability;
  ctaLabel: string;
  ctaUrl: string;
  accent: string;
  theme: PortfolioTheme;
  about: string;
  avatar: string;
  banner: string;
  logo: string;
  socials: Labeled[];
  links: Labeled[];
  tools: { name: string; icon: string }[];
  memberSince: string;
  analytics: Analytics;
}

export type Block =
  | { id: string; type: 'image'; src: string }
  | { id: string; type: 'text'; text: string }
  | { id: string; type: 'video'; url: string }
  | { id: string; type: 'embed'; url: string }
  | { id: string; type: 'grid'; images: string[] };

export interface Attachment {
  name: string;
  src: string;
}

export interface Project {
  id: string;
  userId: string;
  title: string;
  description: string;
  tags: string[];
  categories: string[];
  tools: string[];
  collaborators: string[];
  visibility: Visibility;
  password: string;
  publishAt: string;
  adult: boolean;
  status: 'draft' | 'published';
  cover: string;
  blocks: Block[];
  attachments: Attachment[];
  cta: Labeled;
  pinned: boolean;
  views: number;
  likes: number;
  createdAt: string;
}

export type BoardItem = { kind: 'project'; projectId: string } | { kind: 'image'; src: string };

export interface Board {
  id: string;
  userId: string; // owner
  title: string;
  category: BoardCategory;
  items: BoardItem[];
  members?: string[]; // invited collaborator user ids (excludes owner)
}

export interface DB {
  accounts: Account[];
  profiles: Profile[];
  projects: Project[];
  boards: Board[];
}

export interface Session {
  userId: string;
}

const DB_KEY = 'wecr8.db.v3';
const SESSION_KEY = 'wecr8.session.v3';

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
export const CATEGORIES = [
  'Graphic Design',
  'Photography',
  'Hair & Beauty',
  'Fashion & Apparel',
  'Illustration',
  'UI/UX & Web Design',
  'Branding & Identity',
  '3D & Motion',
  'Fine Art & Painting',
  'Makeup & Nail Art',
  'Interior & Architecture',
  'Videography & Film',
  'Typography',
  'Packaging',
];

export const uid = (prefix: string) => `${prefix}_${crypto.randomUUID().slice(0, 8)}`;

export const svgCover = (a: string, b: string, label: string) =>
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
      <rect width="800" height="800" fill="url(#g)"/>
      <text x="50%" y="50%" fill="#fff" font-family="Arial Black" font-size="64"
        text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`,
  );

export function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

// Validates type and size, then returns a data URL (or null if rejected).
export async function readImage(file: File): Promise<string | null> {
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

export async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function bumpAnalytics(d: DB, userId: string, key: keyof Analytics): DB {
  return {
    ...d,
    profiles: d.profiles.map((p) =>
      p.userId === userId ? { ...p, analytics: { ...p.analytics, [key]: p.analytics[key] + 1 } } : p,
    ),
  };
}

export function emptyProject(userId: string, overrides: Partial<Project> = {}): Project {
  return {
    id: uid('p'),
    userId,
    title: '',
    description: '',
    tags: [],
    categories: [],
    tools: [],
    collaborators: [],
    visibility: 'public',
    password: '',
    publishAt: '',
    adult: false,
    status: 'draft',
    cover: '',
    blocks: [],
    attachments: [],
    cta: { label: '', url: '' },
    pinned: false,
    views: 0,
    likes: 0,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

// Fresh install: no accounts, profiles, projects or boards.
function emptyDb(): DB {
  return { accounts: [], profiles: [], projects: [], boards: [] };
}

// Fills fields added after a user's data was first saved, so older localStorage data keeps working.
function normalizeDb(db: DB): DB {
  return {
    ...db,
    profiles: db.profiles.map((p) => ({ ...p, theme: p.theme ?? 'light' })),
  };
}

interface StoreValue {
  db: DB;
  session: Session | null;
  update: (fn: (db: DB) => DB) => void;
  signUp: (email: string, password: string, username: string) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signOut: () => void;
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    (async () => {
      const raw = localStorage.getItem(DB_KEY);
      setDb(raw ? normalizeDb(JSON.parse(raw) as DB) : emptyDb());
      const s = localStorage.getItem(SESSION_KEY);
      if (s) setSession(JSON.parse(s) as Session);
    })();
  }, []);

  useEffect(() => {
    if (!db) return;
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // Quota exceeded: data stays in memory for this session only.
    }
  }, [db]);

  if (!db) return <div style={{ padding: 40 }}>Loading…</div>;

  const value: StoreValue = {
    db,
    session,
    update: (fn) => setDb((prev) => (prev ? fn(prev) : prev)),
    signUp: async (email, password, username) => {
      const clean = username.toLowerCase().replace(/[^a-z0-9-]/g, '');
      if (!clean) return 'Choose a username (letters, numbers, dashes).';
      if (db.accounts.some((a) => a.email === email.toLowerCase())) return 'Email already registered.';
      if (db.accounts.some((a) => a.username === clean)) return 'Username is taken.';
      const id = uid('u');
      const next: DB = {
        ...db,
        accounts: [...db.accounts, { id, email: email.toLowerCase(), passwordHash: await sha256(password), username: clean }],
        profiles: [
          ...db.profiles,
          {
            userId: id,
            displayName: username,
            title: '',
            location: '',
            availability: 'Taking Clients',
            ctaLabel: 'Link',
            ctaUrl: '',
            accent: '#0D9488',
            theme: 'light',
            about: '',
            avatar: '',
            banner: '',
            logo: '',
            socials: [],
            links: [],
            tools: [],
            memberSince: new Date().toISOString(),
            analytics: { profileViews: 0, projectViews: 0, ctaClicks: 0, boardSaves: 0 },
          },
        ],
      };
      setDb(next);
      const s = { userId: id };
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      setSession(s);
      return null;
    },
    signIn: async (email, password) => {
      const acc = db.accounts.find((a) => a.email === email.toLowerCase());
      if (!acc) return 'No account with that email.';
      if (acc.passwordHash !== (await sha256(password))) return 'Incorrect password.';
      const s = { userId: acc.id };
      localStorage.setItem(SESSION_KEY, JSON.stringify(s));
      setSession(s);
      return null;
    },
    signOut: () => {
      localStorage.removeItem(SESSION_KEY);
      setSession(null);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
