import { Link } from 'react-router-dom';
import { Logo } from '../components/Logo';
import { svgCover } from '../store';

const CATEGORIES = [
  { label: 'GRAPHIC DESIGN', icon: '◐' },
  { label: 'PHOTOGRAPHY', icon: '◉' },
  { label: 'BEAUTY & HAIR', icon: '✂' },
  { label: 'FASHION & ART', icon: '✎' },
];

const FEATURES = [
  { t: 'Customizable Profiles', d: 'Your accent color, links, tools and availability, all in one place.' },
  { t: 'Seamless Case Studies', d: 'Stack 1400px-wide slices with zero gaps for multi-part work.' },
  { t: 'Boards', d: 'Pin existing projects or upload inspiration to moodboards.' },
  { t: 'Collaborations', d: 'Tag co-creators and show shared projects on both portfolios.' },
  { t: 'Analytics', d: 'Track profile views, project views, CTA clicks and board saves.' },
];

const FAQ = [
  { q: 'Is WECR8 really free?', a: 'Yes. Profiles, portfolios, boards and analytics are free.' },
  { q: 'What file types can I upload?', a: 'JPEG, PNG and GIF, up to 50MB per file.' },
  { q: 'Can I change my accent color?', a: 'Yes. Pick any color in the dashboard and it updates buttons, tabs and links.' },
  { q: 'Who can see my portfolio?', a: 'Anyone with your link at wecr8.app/<username>.' },
];

export default function Landing() {
  return (
    <div>
      <header className="hero">
        <div className="container">
          <nav className="topbar">
            <Link to="/explore">EXPLORE</Link>
            <Link to="/login">LOGIN</Link>
          </nav>
          <div className="logo-wrap">
            <Logo color="#FFFFFF" height={96} />
          </div>
          <h1>CREATE YOUR SPACE. SHOW YOUR TALENT.</h1>
          <p className="sub">
            Create a personalized portfolio that puts your work, skills, and creativity on display. Whether you're a
            designer, photographer, hairstylist, or artist, WECR8 gives you a space to call your own.
          </p>
          <Link className="btn pill" to="/signup">Create your portfolio</Link>

          <div className="collage" aria-hidden="true">
            <div className="card" style={{ width: 230, height: 200, left: 0, top: 150, transform: 'rotate(-6deg)' }}>
              <img src={svgCover('#fde68a', '#f472b6', 'PACKAGING')} alt="" />
            </div>
            <div className="card" style={{ width: 260, height: 230, left: 170, top: 90, transform: 'rotate(2deg)', zIndex: 2 }}>
              <img src={svgCover('#99f6e4', '#0f766e', 'BRAND')} alt="" />
            </div>
            <div className="card" style={{ width: 230, height: 200, right: 0, top: 150, transform: 'rotate(5deg)' }}>
              <img src={svgCover('#c4b5fd', '#4c1d95', 'MERCH')} alt="" />
            </div>
            <div className="avatar">
              <img src={svgCover('#f59e0b', '#be123c', 'MM')} alt="" />
            </div>
            <div className="name">Mandy Malcolm</div>
          </div>
        </div>
      </header>

      <section className="section">
        <div className="container">
          <h2>MADE FOR EVERY KIND OF CREATIVE.</h2>
          <p className="lead">From digital designs to hands-on artistry, your work belongs here.</p>
          <div className="cat-list">
            {CATEGORIES.map((c) => (
              <div className="cat-item" key={c.label}>
                <span aria-hidden="true">{c.icon}</span>
                {c.label}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wave-section">
        <div className="container">
          <h2 style={{ fontFamily: "'Bebas Neue', Impact, sans-serif", fontWeight: 400, fontSize: 36, margin: 0 }}>
            FEATURES
          </h2>
          <div className="features-grid">
            {FEATURES.map((f) => (
              <div key={f.t}>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2>FAQ</h2>
          <div className="faq" style={{ marginTop: 20 }}>
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band">
        <h2>ONE LINK. YOUR ENTIRE CREATIVE WORLD.</h2>
        <p style={{ margin: '8px 0 22px' }}>Everything people need to know about you and your work, all in one place.</p>
        <Link className="btn" style={{ background: '#fff', color: 'var(--teal)' }} to="/signup">
          Start creating with WECR8 →
        </Link>
      </section>

      <footer className="footer">
        ALL RIGHTS RESERVED · WECR8
      </footer>
    </div>
  );
}
