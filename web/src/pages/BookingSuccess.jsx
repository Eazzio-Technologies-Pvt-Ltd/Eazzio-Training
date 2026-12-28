import { Link, useSearchParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { CheckCircle2 } from 'lucide-react';

export default function BookingSuccess() {
  const [params] = useSearchParams();
  const ref = params.get('ref') || 'PENDING';

  return (
    <div style={{ maxWidth: 640, margin: '80px auto', padding: '0 20px', textAlign: 'center' }}>
      <Helmet>
        <title>Booking Confirmed | Eazzio Training</title>
      </Helmet>
      <CheckCircle2 size={56} color="#16a34a" style={{ margin: '0 auto 16px' }} />
      <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 10 }}>Booking Confirmed!</h1>
      <p style={{ color: '#475569', marginBottom: 20 }}>
        Your seat is confirmed. Please check your email for the receipt and joining link.
      </p>
      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, marginBottom: 28 }}>
        <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Booking Reference</div>
        <div style={{ fontSize: '1.3rem', fontWeight: 700, letterSpacing: '0.04em' }}>{ref}</div>
      </div>
      <Link to="/" style={{ background: '#2563eb', color: '#fff', padding: '12px 24px', borderRadius: 10, textDecoration: 'none', fontWeight: 600 }}>
        Back to Home
      </Link>
    </div>
  );
}
