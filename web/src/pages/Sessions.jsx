import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowRight } from 'lucide-react';
import { SERVICE_SECTIONS as FALLBACK_SECTIONS } from '../data/services';
import './Training.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function groupServices(services) {
  const map = new Map();
  for (const s of services) {
    if (!map.has(s.section)) {
      map.set(s.section, { id: s.section, title: s.sectionTitle, services: [] });
    }
    map.get(s.section).services.push({ ...s, id: s.slug || s.id });
  }
  return Array.from(map.values());
}

export default function Sessions({ embedded = false }) {
  const [sections, setSections] = useState(FALLBACK_SECTIONS);

  useEffect(() => {
    fetch(`${API_BASE}/api/v1/training/services`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.services) && d.services.length > 0) {
          setSections(groupServices(d.services));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className={embedded ? '' : 'training-page'} style={embedded ? {} : { minHeight: '100vh' }}>
      <Helmet><title>Training Services | Eazzio Training</title></Helmet>
      {!embedded && (
        <header className="et-nav">
          <div className="training-container et-nav-inner">
            <Link to="/" className="et-brand"><span className="et-brand-dot" /><span>Eazzio <strong>Training</strong></span></Link>
            <nav className="et-nav-links">
              <Link to="/sessions">Services</Link>
              <Link to="/corporate">Book</Link>
              <Link to="/" className="et-nav-cta">Home</Link>
            </nav>
          </div>
        </header>
      )}
      <main className={embedded ? '' : 'training-container'} style={embedded ? {} : { padding: '40px 24px 80px' }}>
        <h1 style={{ fontSize: embedded ? '1.65rem' : '2.2rem', fontWeight: 800, margin: '0 0 6px' }}>
          Training Services
        </h1>
        <p style={{ color: '#475569', marginBottom: 28, fontSize: embedded ? '0.92rem' : '1rem' }}>
          Choose a service below to book a seat or send a request.
        </p>

        <div className="space-y-10">
          {sections.map((section) => (
            <section key={section.id}>
              <h2 className="text-xs font-extrabold tracking-widest uppercase text-slate-500 mb-3">
                {section.title}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {section.services.map((s) => (
                  <article
                    key={s.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <h3 className="text-lg font-extrabold text-slate-900 m-0">{s.name}</h3>
                      <p className="text-sm text-slate-600 m-0">{s.summary}</p>
                      <div className="pt-2 space-y-1 text-xs text-slate-700">
                        {s.covers && <div><strong>Covers:</strong> {s.covers}</div>}
                        {s.forWhom && <div><strong>For:</strong> {s.forWhom}</div>}
                        {s.duration && <div><strong>Duration:</strong> {s.duration}</div>}
                        <div><strong>Price:</strong> {s.price}</div>
                        {s.extra && <div className="text-emerald-700 font-semibold"><strong>Extra:</strong> {s.extra}</div>}
                      </div>
                    </div>
                    <Link
                      to={`${embedded ? '/client/book' : '/corporate'}?service=${s.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-bold no-underline w-fit"
                      style={{ color: '#00875a' }}
                    >
                      {s.action === 'book' ? 'Book Seat & Pay' : 'Send Request'} <ArrowRight size={15} />
                    </Link>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
