import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Ticket, Award, Printer, ExternalLink } from 'lucide-react';
import { authFetch } from '../utils/api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export function ClientVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch(`${API_BASE}/api/v1/training/me/vouchers`)
      .then((r) => r.json())
      .then((d) => { if (d.success) setVouchers(d.vouchers || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        <Helmet><title>Vouchers | Eazzio Training</title></Helmet>
        Loading vouchers...
      </div>
    );
  }

  if (vouchers.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center shadow-sm">
        <Helmet><title>Vouchers | Eazzio Training</title></Helmet>
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
          <Ticket size={24} />
        </div>
        <h2 className="text-lg font-bold text-slate-900 m-0 mb-1">No active vouchers yet</h2>
        <span className="inline-block mb-2 text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
          Under Development
        </span>
        <p className="text-sm text-slate-500 m-0">
          Automatic ₹500 TCTC voucher issuance is currently under development and will appear here once enabled after confirmed webinar attendance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Helmet><title>Vouchers | Eazzio Training</title></Helmet>
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 m-0">Vouchers</h1>
        <p className="text-sm text-slate-500 mt-1 m-0">Single-use ₹500 TCTC course vouchers.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {vouchers.map((v) => {
          const expired = new Date(v.expiresAt) < new Date();
          return (
            <div key={v.id} className="bg-white border-2 border-amber-200 rounded-2xl p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full">
                  <Ticket size={13} /> ₹{Math.round((v.valuePaise || 50000) / 100)} Voucher
                </span>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${v.redeemed ? 'bg-slate-100 text-slate-500' : expired ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
                  {v.redeemed ? 'REDEEMED' : expired ? 'EXPIRED' : 'ACTIVE'}
                </span>
              </div>
              <div className="text-lg font-extrabold text-slate-900 tracking-wide">{v.code}</div>
              <div className="text-xs text-slate-600">{v.registration?.session?.title || 'Eazzio Webinar'}</div>
              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                Expires: {new Date(v.expiresAt).toLocaleDateString('en-IN')}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ClientCertificates() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch(`${API_BASE}/api/v1/training/me/certificates`)
      .then((r) => r.json())
      .then((d) => { if (d.success) setCertificates(d.certificates || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
        <Helmet><title>Certificates | Eazzio Training</title></Helmet>
        Loading certificates...
      </div>
    );
  }

  if (certificates.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-10 text-center shadow-sm">
        <Helmet><title>Certificates | Eazzio Training</title></Helmet>
        <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
          <Award size={24} />
        </div>
        <h2 className="text-lg font-bold text-slate-900 m-0 mb-1">No certificates yet</h2>
        <p className="text-sm text-slate-500 m-0">
          Attendance certificates issued by Eazzio Technologies Pvt Ltd will appear here once an event is completed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Helmet><title>Certificates | Eazzio Training</title></Helmet>
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 m-0">Certificates</h1>
        <p className="text-sm text-slate-500 mt-1 m-0">Verified attendance certificates issued by Eazzio Technologies Pvt Ltd.</p>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {certificates.map((c) => (
          <div key={c.id} className="bg-white border-2 border-emerald-200 rounded-2xl p-5 shadow-sm space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                <Award size={13} /> Verified Certificate
              </div>
              <div className="flex items-center gap-1.5 print:hidden">
                <Link
                  to={`/verify/${encodeURIComponent(c.code)}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold no-underline"
                >
                  <ExternalLink size={12} /> Verify
                </Link>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white cursor-pointer"
                >
                  <Printer size={12} /> Print
                </button>
              </div>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 m-0">{c.recipientName}</h3>
            <p className="text-xs text-slate-600 m-0">{c.courseTitle}</p>
            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Code: <strong className="text-slate-800">{c.code}</strong></span>
              <span>Issued: {new Date(c.issuedAt).toLocaleDateString('en-IN')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
