import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useSearchParams } from 'react-router-dom';
import { Building2, ArrowLeft, Calendar, Users, FileText } from 'lucide-react';
import { SERVICE_SECTIONS as FALLBACK_SECTIONS } from '../data/services';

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

export default function Corporate({ embedded = false }) {
  const [params] = useSearchParams();
  const [sections, setSections] = useState(FALLBACK_SECTIONS);
  const initialServiceId = params.get('service') || FALLBACK_SECTIONS[0].services[0].id;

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

  const [form, setForm] = useState(() => {
    let profile = {};
    try {
      profile = JSON.parse(localStorage.getItem('et_user') || '{}') || {};
    } catch {
      profile = {};
    }
    const rawMobile = String(profile.mobile || '').replace(/[\s\-()]/g, '');
    const phone = rawMobile.startsWith('+91') ? rawMobile.slice(3) : rawMobile.replace(/^\+/, '');
    return {
      serviceId: initialServiceId,
      organisation: profile.organisation || '',
      name: profile.name || '',
      email: profile.email || '',
      countryCode: '+91',
      phone,
      teamSize: '',
      mode: 'ONLINE',
      location: '',
      preferredDate: '',
      preferredTime: '10:00',
      sessionDuration: '2 hours',
      requirement: '',
      topic: '',
      consent: false,
    };
  });
  const [status, setStatus] = useState({ type: 'idle', message: '' });

  const allServices = sections.flatMap((s) => s.services);
  const selectedService = allServices.find((s) => s.id === form.serviceId) || allServices[0];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: 'loading', message: '' });
    const mobile = `${form.countryCode}${form.phone.replace(/[\s\-()]/g, '')}`;
    const fullTopic = [
      `[Service: ${selectedService.name}]`,
      `[Time: ${form.preferredTime}]`,
      `[Duration: ${form.sessionDuration}]`,
      selectedService.isCustom ? `[Requirement: ${form.requirement}]` : '',
      form.topic || '',
    ].filter(Boolean).join(' ');

    try {
      const token = localStorage.getItem('et_token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_BASE}/api/v1/training/enquiries`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          type: selectedService.action === 'book' ? 'CORPORATE' : 'CORPORATE',
          organisation: form.organisation,
          name: form.name,
          email: form.email,
          mobile,
          teamSize: form.teamSize,
          location: form.mode === 'ONLINE' ? 'Online' : `${form.location} (${form.mode})`,
          topic: fullTopic,
          preferredDate: form.preferredDate || undefined,
          consent: form.consent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: 'error', message: data.message || 'Please check the form fields.' });
        return;
      }
      setStatus({
        type: 'success',
        message: selectedService.action === 'book'
          ? 'Booking request saved! Online checkout will open once Razorpay test keys are enabled.'
          : data.message || 'Request received! Our team will contact you within 2 working days.',
      });
    } catch {
      setStatus({ type: 'error', message: 'Network error. Please try again.' });
    }
  };

  return (
    <div style={embedded ? { width: '100%' } : { maxWidth: 920, margin: '0 auto', padding: '48px 20px 96px' }}>
      <Helmet>
        <title>Book Appointment | Eazzio Training</title>
      </Helmet>

      {!embedded && (
        <Link to="/" className="inline-flex items-center gap-1.5 text-blue-600 no-underline mb-6 font-medium text-sm">
          <ArrowLeft size={16} /> Back to Home
        </Link>
      )}

      <div className="mb-6">
        <div className="flex items-center gap-2.5 mb-2">
          <Building2 size={24} className="text-emerald-600" />
          <h1 className="text-2xl font-extrabold text-slate-900 m-0">Book a Training Service</h1>
        </div>
        <p className="text-sm text-slate-600 m-0">
          Select a service to see its details, then choose your preferred date, time, and venue.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section 1: Appointment Details */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 m-0 flex items-center gap-2">
            <Calendar size={18} className="text-emerald-600" /> 1. Appointment Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800 min-w-0 sm:col-span-2">
              Service Type *
              <select
                name="serviceId"
                value={form.serviceId}
                onChange={handleChange}
                className="w-full min-w-0 p-2.5 rounded-lg border border-slate-300 font-normal bg-white"
              >
                {sections.map((sec) => (
                  <optgroup key={sec.id} label={sec.title}>
                    {sec.services.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>

            {/* Selected Service Detail Card */}
            <div className="sm:col-span-2 bg-white border border-slate-200 border-l-4 border-l-emerald-500 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-base font-extrabold text-slate-900">{selectedService.name}</div>
                  <p className="text-sm text-slate-600 m-0 mt-0.5">{selectedService.summary}</p>
                </div>
                <span className="shrink-0 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {selectedService.action === 'book' ? 'Book & Pay' : 'Send Request'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 text-xs">
                {selectedService.covers && (
                  <div className="bg-slate-50 rounded-lg px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Covers</div>
                    <div className="text-slate-800 font-medium mt-0.5">{selectedService.covers}</div>
                  </div>
                )}
                {selectedService.forWhom && (
                  <div className="bg-slate-50 rounded-lg px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">For</div>
                    <div className="text-slate-800 font-medium mt-0.5">{selectedService.forWhom}</div>
                  </div>
                )}
                {selectedService.duration && (
                  <div className="bg-slate-50 rounded-lg px-3 py-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Duration</div>
                    <div className="text-slate-800 font-medium mt-0.5">{selectedService.duration}</div>
                  </div>
                )}
                <div className="bg-slate-50 rounded-lg px-3 py-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Price</div>
                  <div className="text-slate-900 font-bold mt-0.5">{selectedService.price}</div>
                </div>
              </div>

              {selectedService.extra && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
                  Extra: {selectedService.extra}
                </div>
              )}
            </div>

            {selectedService.isCustom && (
              <label className="grid gap-1.5 text-sm font-semibold text-slate-800 sm:col-span-2">
                Your requirement *
                <textarea
                  name="requirement"
                  required
                  rows={3}
                  placeholder="Tell us the topic, team size, and goal..."
                  value={form.requirement}
                  onChange={handleChange}
                  className="w-full p-2.5 rounded-lg border border-emerald-400 font-normal text-sm"
                />
              </label>
            )}

            <label className="grid gap-1.5 text-sm font-semibold text-slate-800 min-w-0">
              Mode *
              <select name="mode" value={form.mode} onChange={handleChange} className="w-full min-w-0 p-2.5 rounded-lg border border-slate-300 font-normal bg-white">
                <option value="ONLINE">Online (Live)</option>
                <option value="ONSITE">On-site (at your venue)</option>
                <option value="HYBRID">Hybrid</option>
              </select>
            </label>
            {form.mode !== 'ONLINE' && (
              <label className="grid gap-1.5 text-sm font-semibold text-slate-800 min-w-0">
                Preferred Venue / City *
                <input name="location" required placeholder="e.g. Jamshedpur / Ranchi" value={form.location} onChange={handleChange} className="w-full min-w-0 p-2.5 rounded-lg border border-slate-300 font-normal" />
              </label>
            )}
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800 min-w-0">
              Preferred Date *
              <input name="preferredDate" type="date" required value={form.preferredDate} onChange={handleChange} className="w-full min-w-0 p-2.5 rounded-lg border border-slate-300 font-normal" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800 min-w-0">
              Preferred Time *
              <input
                type="time"
                name="preferredTime"
                required
                value={form.preferredTime}
                onChange={handleChange}
                className="w-full min-w-0 p-2.5 rounded-lg border border-slate-300 font-normal bg-white"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800 min-w-0">
              Session Duration *
              <select
                name="sessionDuration"
                value={form.sessionDuration}
                onChange={handleChange}
                className="w-full min-w-0 p-2.5 rounded-lg border border-slate-300 font-normal bg-white"
              >
                <option value="90 minutes">90 minutes</option>
                <option value="2 hours">2 hours</option>
                <option value="3 hours">3 hours</option>
                <option value="Half day (4 hrs)">Half day (4 hrs)</option>
                <option value="Full day (8 hrs)">Full day (8 hrs)</option>
                <option value="2 days">2 days</option>
                <option value="Custom">Custom</option>
              </select>
            </label>
          </div>
        </section>

        {/* Section 2: Contact & Organisation */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 m-0 flex items-center gap-2">
            <Users size={18} className="text-emerald-600" /> 2. Contact &amp; Organisation
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
              Organisation / College Name *
              <input name="organisation" required placeholder="Company or College name" value={form.organisation} onChange={handleChange} className="p-2.5 rounded-lg border border-slate-300 font-normal" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
              Team / Batch Size
              <input name="teamSize" placeholder="e.g. 25" value={form.teamSize} onChange={handleChange} className="p-2.5 rounded-lg border border-slate-300 font-normal" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
              Contact Person *
              <input name="name" required placeholder="Full name" value={form.name} onChange={handleChange} className="p-2.5 rounded-lg border border-slate-300 font-normal" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
              Email *
              <input name="email" type="email" required placeholder="you@example.com" value={form.email} onChange={handleChange} className="p-2.5 rounded-lg border border-slate-300 font-normal" />
            </label>
          </div>
          <div>
            <span className="block text-sm font-semibold text-slate-800 mb-1.5">Mobile Number *</span>
            <div className="grid grid-cols-[110px_1fr] gap-2">
              <select name="countryCode" value={form.countryCode} onChange={handleChange} className="p-2.5 rounded-lg border border-slate-300 bg-white">
                <option value="+91">+91</option>
                <option value="+1">+1</option>
                <option value="+44">+44</option>
                <option value="+971">+971</option>
                <option value="+65">+65</option>
              </select>
              <input name="phone" type="tel" placeholder="9876543210" required value={form.phone} onChange={handleChange} className="p-2.5 rounded-lg border border-slate-300" />
            </div>
          </div>
        </section>

        {/* Section 3: Notes & Submit */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-slate-900 m-0 flex items-center gap-2">
            <FileText size={18} className="text-emerald-600" /> 3. Additional Notes
          </h2>
          <textarea
            name="topic"
            rows={2}
            placeholder="Any extra details (optional)..."
            value={form.topic}
            onChange={handleChange}
            className="w-full p-2.5 rounded-lg border border-slate-300 text-sm"
          />
          <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
            <input type="checkbox" name="consent" checked={form.consent} onChange={handleChange} className="mt-0.5" />
            I agree to be contacted by Eazzio Training (Eazzio Technologies Pvt Ltd) regarding this request.
          </label>

          {status.type === 'success' && <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">{status.message}</div>}
          {status.type === 'error' && <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">{status.message}</div>}

          <button
            type="submit"
            disabled={status.type === 'loading'}
            className="w-full sm:w-auto px-8 py-3 rounded-lg font-bold text-sm border-0 cursor-pointer"
            style={{ background: '#00d790', color: '#081538' }}
          >
            {status.type === 'loading'
              ? 'Submitting...'
              : selectedService.action === 'book'
              ? 'Book Seat & Pay →'
              : 'Send Request →'}
          </button>
        </section>
      </form>
    </div>
  );
}
