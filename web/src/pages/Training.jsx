import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  CheckCircle2,
  ArrowRight,
  Clock,
  Globe,
  ShieldCheck,
  Award,
  Briefcase,
  ChevronDown,
  Calendar,
} from 'lucide-react';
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

const HOW_IT_WORKS = [
  { step: '01', title: 'Pick a Service', desc: 'Browse workshops for students, colleges, businesses, or request custom training.' },
  { step: '02', title: 'Choose Date, Time & Venue', desc: 'Pick your preferred slot and mode (Jamshedpur, Ranchi, or Live Online) at booking.' },
  { step: '03', title: 'Team Assigned & Delivered', desc: 'Our team assigns a trainer, delivers the session, and tracks attendance.' },
  { step: '04', title: 'Completion & Follow-up', desc: 'Completion proof is verified and eligible ₹500 TCTC vouchers are issued.' },
];

const FAQS = [
  {
    q: 'Who handles billing and certificates?',
    a: 'Eazzio Technologies Pvt Ltd handles all training, billing, and certificates for Eazzio Training.',
  },
  {
    q: 'Are session dates fixed or chosen by us?',
    a: 'All sessions, webinars, and sprints are scheduled around your booking — choose your preferred date, time slot, and venue.',
  },
  {
    q: 'Where are on-site sessions available?',
    a: 'On-site seminars and corporate sprints start in Jamshedpur and Ranchi. Online sessions are open globally.',
  },
  {
    q: 'Can businesses request custom AI or tech training?',
    a: 'Yes. Pick "Custom Training" and describe your topic, team size, and goal — our team will follow up with a tailored quote.',
  },
];

const INTEREST_OPTIONS = [
  { value: 'webinar', label: 'For Students & Freshers' },
  { value: 'college', label: 'For Colleges & Campuses' },
  { value: 'corporate', label: 'For Businesses & Corporates' },
  { value: 'custom', label: 'Custom Training' },
  { value: 'books', label: 'Eazzio Books Demo' },
  { value: 'payroll', label: 'Eazzio Payroll Demo' },
  { value: 'transforce', label: 'TR@NSForce Demo' },
];

export default function Training() {
  const [sections, setSections] = useState(FALLBACK_SECTIONS);
  const [activeSectionId, setActiveSectionId] = useState(FALLBACK_SECTIONS[0].id);
  const [openFaq, setOpenFaq] = useState(0);

  const [form, setForm] = useState({
    name: '',
    email: '',
    countryCode: '+91',
    phone: '',
    interest: 'corporate',
    consent: false,
  });
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetch(`${API_BASE}/api/v1/training/services`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.services) && d.services.length > 0) {
          const grouped = groupServices(d.services);
          setSections(grouped);
          setActiveSectionId(grouped[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const allServices = sections.flatMap((s) => s.services);
  const featured = allServices[0] || null;
  const activeSection = sections.find((s) => s.id === activeSectionId) || sections[0];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: 'loading', message: '' });
    setErrors({});
    const fullMobile = `${form.countryCode}${form.phone.replace(/[\s\-()]/g, '')}`;
    try {
      const res = await fetch(`${API_BASE}/api/v1/training/interest`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          mobile: fullMobile,
          interest: form.interest,
          consent: form.consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors || {});
        setStatus({ type: 'error', message: data.message || 'Please check the form fields.' });
        return;
      }
      setStatus({ type: 'success', message: data.message || 'Thank you! We will contact you soon.' });
      setForm({ name: '', email: '', countryCode: '+91', phone: '', interest: 'corporate', consent: false });
    } catch {
      setStatus({ type: 'error', message: 'Network error. Please try again.' });
    }
  };

  return (
    <div className="training-page">
      <Helmet>
        <title>Eazzio Training | AI, Tech & Automation Workshops</title>
        <meta
          name="description"
          content="Short, practical AI and tech workshops for students, colleges, and businesses. Made by Eazzio Technologies Pvt Ltd."
        />
      </Helmet>

      {/* Sticky Navbar */}
      <header className="et-nav">
        <div className="training-container et-nav-inner">
          <Link to="/" className="et-brand" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', fontWeight: 900, fontSize: '1.35rem', letterSpacing: '-0.04em', color: '#0B1437', lineHeight: 1 }}>
              e
              <svg width="16" height="17" viewBox="0 0 24 24" fill="#0CD693" style={{ margin: '0 1px', transform: 'translateY(1px)' }} aria-hidden="true">
                <path d="M12 2L3 21l9-4.5L21 21L12 2z" />
              </svg>
              zzio
            </span>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.16em', color: '#0CD693', textTransform: 'uppercase', marginTop: 2 }}>
              TRAINING
            </span>
          </Link>
          <nav className="et-nav-links">
            <a href="#services">Services</a>
            <Link to="/sessions">Browse All</Link>
            <Link to="/corporate">Book Appointment</Link>
            <Link to="/login">Login</Link>
            <Link to="/signup" className="et-nav-cta">Sign Up</Link>
          </nav>
        </div>
      </header>

      {/* Split Hero */}
      <section className="training-hero">
        <div className="training-container et-hero-split">
          <div className="et-hero-left">
            <span className="training-eyebrow">Eazzio Training · Made by Eazzio Technologies Pvt Ltd</span>
            <h1>Practical AI, Tech &amp; Automation Training</h1>
            <p className="training-subtitle">
              Short, hands-on workshops for students, colleges, and businesses — scheduled around
              your preferred date, time, and venue.
            </p>
            <div className="training-hero-meta">
              <span><Clock size={16} /> Flexible scheduling</span>
              <span><Globe size={16} /> Global online</span>
              <span><ShieldCheck size={16} /> On-site: Jamshedpur &amp; Ranchi</span>
            </div>
            <div className="training-hero-actions">
              <Link to="/sessions" className="training-cta-btn">
                Browse Services <ArrowRight size={18} />
              </Link>
              <Link to="/corporate" className="training-cta-secondary">
                Book Appointment
              </Link>
            </div>
          </div>

          {featured && (
            <div className="et-hero-card">
              <div className="et-hero-card-label">Featured Service</div>
              <span className="track-badge">FOR STUDENTS &amp; FRESHERS</span>
              <h3>{featured.name}</h3>
              <p>{featured.summary}</p>
              <div className="et-hero-card-meta">
                <div><Calendar size={15} /> Flexible (chosen at booking)</div>
                <div><strong>Price:</strong> {featured.price}</div>
              </div>
              <Link to={`/corporate?service=${featured.id}`} className="training-cta-btn et-full-btn">
                {featured.action === 'book' ? 'Book Seat & Pay' : 'Send Request'} <ArrowRight size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Value Strip */}
      <section className="et-stats">
        <div className="training-container et-stats-grid">
          <div><Award size={20} /> <strong>Eazzio Technologies</strong><span>Training &amp; Certificates</span></div>
          <div><Briefcase size={20} /> <strong>For Teams &amp; Colleges</strong><span>Books, Payroll &amp; TR@NSForce Demos</span></div>
          <div><Globe size={20} /> <strong>Flexible Slots</strong><span>Jamshedpur, Ranchi &amp; Online</span></div>
        </div>
      </section>

      {/* Live Services Explorer (Pulled from Prisma DB) */}
      <section className="et-preview" id="services">
        <div className="training-container">
          <h2>Training Services ({allServices.length})</h2>
          <p className="section-lead">Choose a category to explore our live catalog.</p>

          <div className="et-tab-bar" role="tablist" aria-label="Service categories">
            {sections.map((sec) => (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={activeSectionId === sec.id}
                onClick={() => setActiveSectionId(sec.id)}
                className={activeSectionId === sec.id ? 'active' : ''}
              >
                {sec.title}
              </button>
            ))}
          </div>

          <div className="tracks-grid">
            {activeSection.services.map((s) => (
              <article key={s.id} className="track-card">
                <h3>{s.name}</h3>
                <p className="track-desc">{s.summary}</p>
                <div className="track-meta">
                  {s.covers && <div><strong>Covers:</strong> {s.covers}</div>}
                  {s.forWhom && <div><strong>For:</strong> {s.forWhom}</div>}
                  {s.duration && <div><strong>Duration:</strong> {s.duration}</div>}
                  <div><strong>Price:</strong> {s.price}</div>
                  {s.extra && <div style={{ color: '#00875a', fontWeight: 600 }}><strong>Extra:</strong> {s.extra}</div>}
                </div>
                <Link to={`/corporate?service=${s.id}`} className="et-card-link">
                  {s.action === 'book' ? 'Book Seat & Pay' : 'Send Request'} <ArrowRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="et-steps">
        <div className="training-container">
          <h2>How It Works</h2>
          <p className="section-lead">Simple booking from selection to completion.</p>
          <div className="et-steps-grid">
            {HOW_IT_WORKS.map((item) => (
              <div key={item.step} className="et-step-card">
                <span className="et-step-num">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="et-faq">
        <div className="training-container et-faq-inner">
          <h2>Frequently Asked Questions</h2>
          <div className="et-faq-list">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="et-faq-item">
                <button
                  type="button"
                  className="et-faq-q"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <ChevronDown size={18} style={{ transform: openFaq === idx ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                </button>
                {openFaq === idx && <p className="et-faq-a">{item.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interest Form */}
      <section className="training-form-section" id="interest-form">
        <div className="training-container training-form-wrapper">
          <div className="training-form-copy">
            <h2>Request a Callback</h2>
            <p>Tell us what you want to learn or automate — our team will reach out with options and pricing.</p>
            <ul className="training-benefits">
              <li><CheckCircle2 size={18} /> Student placement &amp; mini-project labs</li>
              <li><CheckCircle2 size={18} /> College seminars &amp; campus bootcamps</li>
              <li><CheckCircle2 size={18} /> Corporate AI, Tally, GST &amp; automation sprints</li>
            </ul>
          </div>

          <form className="training-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="name">Full Name *</label>
              <input id="name" name="name" type="text" placeholder="e.g. Aarav Sharma" value={form.name} onChange={handleChange} required />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="email">Email Address *</label>
              <input id="email" name="email" type="email" placeholder="you@example.com" value={form.email} onChange={handleChange} required />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="phone">Mobile Number (with Country Code) *</label>
              <div className="phone-row">
                <select name="countryCode" aria-label="Country Code" value={form.countryCode} onChange={handleChange}>
                  <option value="+91">+91 (IN)</option>
                  <option value="+1">+1 (US/CA)</option>
                  <option value="+44">+44 (UK)</option>
                  <option value="+971">+971 (UAE)</option>
                  <option value="+65">+65 (SG)</option>
                  <option value="+61">+61 (AU)</option>
                </select>
                <input id="phone" name="phone" type="tel" placeholder="9876543210" value={form.phone} onChange={handleChange} required />
              </div>
              {errors.mobile && <span className="field-error">{errors.mobile}</span>}
            </div>
            <div className="form-group">
              <label htmlFor="interest">I am interested in *</label>
              <select id="interest" name="interest" value={form.interest} onChange={handleChange}>
                {INTEREST_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              {errors.interest && <span className="field-error">{errors.interest}</span>}
            </div>
            <div className="form-group checkbox-group">
              <label className="checkbox-label">
                <input type="checkbox" name="consent" checked={form.consent} onChange={handleChange} />
                <span>I agree to be contacted by Eazzio Training regarding my enquiry.</span>
              </label>
              {errors.consent && <span className="field-error">{errors.consent}</span>}
            </div>
            {status.type === 'success' && <div className="form-alert success">{status.message}</div>}
            {status.type === 'error' && <div className="form-alert error">{status.message}</div>}
            <button type="submit" className="training-submit-btn" disabled={status.type === 'loading'}>
              {status.type === 'loading' ? 'Submitting...' : 'Request Callback'}
            </button>
          </form>
        </div>
      </section>

      {/* Multi-column Footer */}
      <footer className="et-footer">
        <div className="training-container et-footer-grid">
          <div>
            <div className="et-footer-brand"><span className="et-brand-dot" /> Eazzio <strong>Training</strong></div>
            <p className="et-footer-copy">Short, practical AI and tech workshops. Made by Eazzio Technologies Pvt Ltd.</p>
          </div>
          <div>
            <h4>Services</h4>
            <ul>
              <li><Link to="/sessions">All Services</Link></li>
              <li><Link to="/corporate">Book Appointment</Link></li>
              <li><Link to="/login">Login</Link></li>
              <li><Link to="/signup">Sign Up</Link></li>
            </ul>
          </div>
          <div>
            <h4>Resources</h4>
            <ul>
              <li><Link to="/terms">Terms</Link></li>
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/refund-policy">Refund Policy</Link></li>
              <li><a href="https://eazzio.com" target="_blank" rel="noopener noreferrer">eazzio.com</a></li>
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li>Jamshedpur &amp; Ranchi (on-site) / Online globally</li>
              <li>Email: <em>[Placeholder — to be confirmed]</em></li>
              <li>WhatsApp: <em>[Placeholder — to be confirmed]</em></li>
            </ul>
          </div>
        </div>
        <div className="training-container et-footer-bottom">
          © {new Date().getFullYear()} Eazzio Training · Made by Eazzio Technologies Pvt Ltd
        </div>
      </footer>
    </div>
  );
}
