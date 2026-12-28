import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ShieldCheck, XCircle, Search, ArrowLeft } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function VerifyCertificate() {
  const { code: paramCode } = useParams();
  const navigate = useNavigate();
  const [inputCode, setInputCode] = useState(paramCode || '');
  const [status, setStatus] = useState(paramCode ? 'loading' : 'idle'); // idle | loading | valid | invalid
  const [cert, setCert] = useState(null);

  useEffect(() => {
    if (!paramCode) { setStatus('idle'); setCert(null); return; }
    setInputCode(paramCode);
    setStatus('loading');
    fetch(`${API_BASE}/api/v1/training/certificates/verify/${encodeURIComponent(paramCode)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.valid && d.certificate) {
          setCert(d.certificate);
          setStatus('valid');
        } else {
          setCert(null);
          setStatus('invalid');
        }
      })
      .catch(() => { setCert(null); setStatus('invalid'); });
  }, [paramCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <Helmet><title>Verify Certificate | Eazzio Training</title></Helmet>

      <div className="max-w-md w-full space-y-5">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 no-underline">
          <ArrowLeft size={14} /> Back to Home
        </Link>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="text-center">
            <div className="text-xl font-extrabold text-slate-900">
              eazzio <span className="text-xs uppercase tracking-wider font-bold" style={{ color: '#00a870' }}>VERIFY</span>
            </div>
            <p className="text-xs text-slate-500 mt-1 m-0">Enter a certificate code to verify authenticity.</p>
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              placeholder="e.g. EZ-CERT-096E-4C7F"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 text-sm uppercase"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-lg text-sm font-bold border-0 cursor-pointer shrink-0"
              style={{ background: '#00d790', color: '#081538' }}
            >
              <Search size={14} /> Verify
            </button>
          </form>

          {status === 'loading' && (
            <div className="text-center py-6 text-sm text-slate-500">Checking certificate...</div>
          )}

          {status === 'valid' && cert && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2 text-sm">
              <div className="inline-flex items-center gap-1.5 text-emerald-700 font-bold">
                <ShieldCheck size={18} /> Authentic Certificate
              </div>
              <div className="text-slate-900 font-extrabold text-base">{cert.recipientName}</div>
              <div className="text-slate-700 text-xs">{cert.courseTitle}</div>
              <div className="pt-2 border-t border-emerald-200/70 flex justify-between text-[11px] text-slate-600">
                <span>Code: <strong>{cert.code}</strong></span>
                <span>Issued: {new Date(cert.issuedAt).toLocaleDateString('en-IN')}</span>
              </div>
            </div>
          )}

          {status === 'invalid' && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-2.5 text-xs text-red-700">
              <XCircle size={18} className="shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">Certificate not found</div>
                <div className="mt-0.5">Please double-check the code and try again.</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
