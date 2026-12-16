import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Availability = 'Taking Clients' | 'Open to Collab' | 'Not Available';

export interface Account {
  id: string;
  email: string;
  passwordHash: string;
  username: string;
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
  about: string;
  avatar: string;
  banner: string;
  logo: string;
  socials: { pinterest?: string; instagram?: string };
  links: { label: string; url: string }[];
  tools: { name: string; icon: string }[];
  memberSince: string;
  analytics: { profileViews: number; projectViews: number; ctaClicks: number; boardSaves: number };
}

export interface Slice {
  src: string;
  type: 'image/jpeg' | 'image/png' | 'image/gif';
}

export interface Project {
  id: string;
  userId: string;
  title: string;
  categories: string[];
  description: string;
  cover: string;
  slices: Slice[];
  tools: string[];
  collaborators: string[];
  pinned: boolean;
  views: number;
  likes: number;
  createdAt: string;
}

export type BoardItem = { kind: 'project'; projectId: string } | { kind: 'image'; src: string };

export interface Board {
  id: string;
  userId: string;
  title: string;
  items: BoardItem[];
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

const DB_KEY = 'wecr8.db.v1';
const SESSION_KEY = 'wecr8.session.v1';

// Placeholder covers encoded as SVG data URIs so the demo looks complete offline.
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

export async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function seedDb(demoHash: string): DB {
  const now = '2026-12-12T00:00:00.000Z';
  return {
    accounts: [{ id: 'u_jane', email: 'jane@wecr8.demo', passwordHash: demoHash, username: 'janedoe' }],
    profiles: [
      {
        userId: 'u_jane',
        displayName: 'Jane Doe',
        title: 'Brand Design | Clothing Mockups',
        location: 'Atlanta, Georgia',
        availability: 'Taking Clients',
        ctaLabel: 'Book Me',
        ctaUrl: 'mailto:jane@wecr8.demo',
        accent: '#0D9488',
        about:
          'Lorem ipsum dolor sit amet consectetur adipiscing elit. Quisque faucibus ex sapien vitae pellentesque sem placerat.',
        avatar: svgCover('#f59e0b', '#be123c', 'JD'),
        banner: svgCover('#5b2e1e', '#3b1a10', 'JANE DOE'),
        logo: '',
        socials: { pinterest: 'https://pinterest.com', instagram: 'https://instagram.com' },
        links: [
          { label: 'Inquiry Form', url: 'https://example.com/inquiry' },
          { label: 'Contact Me', url: 'mailto:jane@wecr8.demo' },
        ],
        tools: [
          { name: 'Procreate', icon: '' },
          { name: 'Photoshop', icon: '' },
          { name: 'Illustrator', icon: '' },
          { name: 'Figma', icon: '' },
        ],
        memberSince: now,
        analytics: { profileViews: 1280, projectViews: 4312, ctaClicks: 86, boardSaves: 139 },
      },
    ],
    projects: [
      {
        id: 'p1',
        userId: 'u_jane',
        title: 'Shirt Design | Process, Creation',
        categories: ['Graphic Design', 'Fashion & Art'],
        description: 'Full process for a streetwear tee: sketch, vectorize, mockup.',
        cover: svgCover('#fdba74', '#7c2d12', 'TEE 01'),
        slices: [
          { src: svgCover('#fdba74', '#7c2d12', 'SLICE 1'), type: 'image/jpeg' },
          { src: svgCover('#fb923c', '#9a3412', 'SLICE 2'), type: 'image/png' },
        ],
        tools: ['Procreate', 'Illustrator'],
        collaborators: [],
        pinned: true,
        views: 1204,
        likes: 88,
        createdAt: now,
      },
      {
        id: 'p2',
        userId: 'u_jane',
        title: 'Mystic Threads | Branding, Merch',
        categories: ['Graphic Design'],
        description: 'Tarot-inspired brand identity and merch line.',
        cover: svgCover('#6d28d9', '#c4b5fd', 'MYSTIC'),
        slices: [{ src: svgCover('#6d28d9', '#4c1d95', 'MYSTIC'), type: 'image/png' }],
        tools: ['Illustrator', 'Photoshop'],
        collaborators: ['John Doe'],
        pinned: false,
        views: 640,
        likes: 41,
        createdAt: now,
      },
      {
        id: 'p3',
        userId: 'u_jane',
        title: 'Senior 2025 | Event Graphics',
        categories: ['Graphic Design'],
        description: 'Senior-year tee collage for a school event.',
        cover: svgCover('#fca5a5', '#dc2626', 'SR 2025'),
        slices: [{ src: svgCover('#fca5a5', '#991b1b', 'SR 2025'), type: 'image/jpeg' }],
        tools: ['Photoshop'],
        collaborators: [],
        pinned: false,
        views: 390,
        likes: 17,
        createdAt: now,
      },
    ],
    boards: [
      {
        id: 'b1',
        userId: 'u_jane',
        title: 'Shirt Designs',
        items: [
          { kind: 'project', projectId: 'p1' },
          { kind: 'project', projectId: 'p3' },
        ],
      },
    ],
  };
}

// Demo sign-in for the seeded account: email jane@wecr8.demo / password "wecr8demo".
export async function getSeedDb(): Promise<DB> {
  const hash = await sha256('wecr8demo');
  return seedDb(hash);
}

interface StoreValue {
  db: DB;
  session: Session | null;
  ready: boolean;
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
      setDb(raw ? (JSON.parse(raw) as DB) : await getSeedDb());
      const s = localStorage.getItem(SESSION_KEY);
      if (s) setSession(JSON.parse(s) as Session);
    })();
  }, []);

  useEffect(() => {
    if (db) {
      try {
        localStorage.setItem(DB_KEY, JSON.stringify(db));
      } catch {
        // Storage quota exceeded (large uploads). Data stays in memory for this session.
      }
    }
  }, [db]);

  const value: StoreValue | null = db
    ? {
        db,
        session,
        ready: true,
        update: (fn) => setDb((prev) => (prev ? fn(prev) : prev)),
        signUp: async (email, password, username) => {
          const clean = username.toLowerCase().replace(/[^a-z0-9-]/g, '');
          if (!clean) return 'Choose a username (letters, numbers, dashes).';
          if (db.accounts.some((a) => a.email === email.toLowerCase())) return 'Email already registered.';
          if (db.accounts.some((a) => a.username === clean)) return 'Username is taken.';
          const id = 'u_' + crypto.randomUUID().slice(0, 8);
          const passwordHash = await sha256(password);
          const next: DB = {
            ...db,
            accounts: [...db.accounts, { id, email: email.toLowerCase(), passwordHash, username: clean }],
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
                about: '',
                avatar: '',
                banner: '',
                logo: '',
                socials: {},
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
      }
    : null;

  if (!value) return <div style={{ padding: 40 }}>Loading…</div>;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}

export function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
