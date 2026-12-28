import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

export default function NotFound() {
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f8fafc', padding: 24, textAlign: 'center' }}>
      <Helmet><title>Page Not Found | Eazzio Training</title></Helmet>
      <div>
        <h1 style={{ fontSize: '3rem', fontWeight: 800, color: '#081538', marginBottom: 8 }}>404</h1>
        <p style={{ color: '#475569', marginBottom: 24 }}>We couldn’t find that page.</p>
        <Link to="/" style={{ background: '#00d790', color: '#081538', padding: '12px 24px', borderRadius: 10, fontWeight: 700, textDecoration: 'none' }}>
          Back to Home
        </Link>
      </div>
    </div>
  );
}
