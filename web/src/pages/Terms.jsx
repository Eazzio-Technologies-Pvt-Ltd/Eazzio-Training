import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft } from 'lucide-react';

export default function Terms() {
  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '48px 20px 96px', lineHeight: 1.7 }}>
      <Helmet>
        <title>Terms, Refund Policy & Privacy | Eazzio Training</title>
      </Helmet>
      <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#2563eb', textDecoration: 'none', marginBottom: 24 }}>
        <ArrowLeft size={16} /> Back to Home
      </Link>
      <h1>Terms, Refund Policy &amp; Privacy Notice</h1>
      <p><strong>Entity:</strong> Eazzio Technologies Pvt Ltd</p>
      <h2>Refund &amp; Cancellation Policy</h2>
      <p><em>[PLACEHOLDER — pending approval from Sagar Sir (PRD §14.3). Do not publish until finalized.]</em></p>
      <h2>GST &amp; Pricing</h2>
      <p><em>[PLACEHOLDER — pending confirmation of GST inclusivity and overseas attendee pricing (PRD §14.2).]</em></p>
      <h2>Privacy Notice</h2>
      <p><em>[PLACEHOLDER — pending legal review under India’s DPDP Act and applicable overseas laws such as GDPR, including rules for minors (PRD §10).]</em></p>
    </div>
  );
}
