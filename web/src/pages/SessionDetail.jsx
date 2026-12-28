import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Calendar, MapPin, Users, Video, CheckCircle2 } from 'lucide-react';
import { formatIstAndLocal, formatInr } from '../utils/time';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function SessionDetail() {
  const { slug } = useParams();
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`${API_BASE}/api/v1/training/sessions/${slug}`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.message || 'Session not found.');
        } else {
          setSession(data.session);
        }
      } catch {
        if (active) setError('Unable to load session details right now.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div style={{ maxWidth: 860, margin: '80px auto', padding: '0 20px' }}>
        Loading session details...
      </div>
    );
  }

  if (error || !session) {
    return (
      <div style={{ maxWidth: 860, margin: '80px auto', padding: '0 20px' }}>
        <h2>{error || 'Session not found'}</h2>
        <Link to="/sessions" style={{ color: '#2563eb' }}>← Back to Sessions</Link>
      </div>
    );
  }

  const time = formatIstAndLocal(session.startAt);
  const seatsLeft = Math.max(0, session.capacity - session.seatsTaken);
  const isFull = seatsLeft <= 0;

  return (
    <div style={{ maxWidth: 920, margin: '0 auto', padding: '48px 20px 96px' }}>
      <Helmet>
        <title>{session.title} | Eazzio Training</title>
        <meta name="description" content={session.description} />
      </Helmet>

      <Link to="/sessions" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#2563eb', textDecoration: 'none', marginBottom: 24, fontWeight: 500 }}>
        <ArrowLeft size={16} /> Back to Sessions
      </Link>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 32, boxShadow: '0 4px 20px rgba(15,23,42,.05)' }}>
        <span style={{ display: 'inline-block', padding: '4px 12px', borderRadius: 999, background: '#dbeafe', color: '#1e40af', fontSize: '0.8rem', fontWeight: 600, marginBottom: 12 }}>
          {session.track}
        </span>
        <h1 style={{ fontSize: 'clamp(1.7rem, 3.5vw, 2.4rem)', fontWeight: 800, margin: '0 0 12px' }}>
          {session.title}
        </h1>
        <p style={{ color: '#475569', lineHeight: 1.6, fontSize: '1.05rem', marginBottom: 24 }}>
          {session.description}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 20, marginBottom: 28 }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Calendar size={18} color="#2563eb" />
            <div>
              <strong>{time.ist}</strong>
              {time.showLocal && <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Your time: {time.local}</div>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            {session.mode === 'ONLINE' ? <Video size={18} color="#2563eb" /> : <MapPin size={18} color="#2563eb" />}
            <div>
              <strong>{session.mode}</strong>
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{session.venue || 'Zoom / Google Meet (link sent after payment)'}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
            <Users size={18} color="#2563eb" />
            <div>
              <strong>{isFull ? 'Sold out' : `${seatsLeft} seats left`}</strong>
              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Trainer: {session.trainerName || 'TBD (Placeholder)'}</div>
            </div>
          </div>
        </div>

        {session.outcomes && (
          <section style={{ marginBottom: 24 }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 10 }}>What You Will Learn</h2>
            <p style={{ color: '#334155', lineHeight: 1.65, whiteSpace: 'pre-line' }}>{session.outcomes}</p>
          </section>
        )}

        {session.agenda && (
          <section style={{ marginBottom: 28 }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: 10 }}>Agenda</h2>
            <p style={{ color: '#334155', lineHeight: 1.65, whiteSpace: 'pre-line' }}>{session.agenda}</p>
          </section>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, borderTop: '1px solid #e2e8f0', paddingTop: 22 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: '0.85rem', color: '#64748b' }}>Registration fee (GST treatment placeholder)</span>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', padding: '2px 8px', borderRadius: 999, background: '#fef3c7', color: '#92400e' }}>
                Under Development
              </span>
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a' }}>{formatInr(session.pricePaise)}</div>
          </div>
          <button
            type="button"
            disabled={isFull}
            style={{
              background: isFull ? '#94a3b8' : '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: 10,
              padding: '13px 28px',
              fontSize: '1rem',
              fontWeight: 600,
              cursor: isFull ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <CheckCircle2 size={18} />
            {isFull ? 'Session Full' : 'Book Seat (Phase 5 Payment)'}
          </button>
        </div>
      </div>
    </div>
  );
}
