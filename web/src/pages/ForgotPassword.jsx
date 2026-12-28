import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const requestOtp = async (e) => {
    e.preventDefault();
    setError(''); setMsg(''); setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/training/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Request failed.'); return; }
      setMsg(data.message);
      setStep(2);
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError(''); setMsg(''); setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/training/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp, password, confirmPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.message || 'Reset failed.'); return; }
      setMsg(data.message);
      setStep(3);
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{ background: 'radial-gradient(circle at 50% 25%, #0e2a5c 0%, #071633 60%, #040d21 100%)' }}
    >
      <Helmet><title>Reset Password | Eazzio Training</title></Helmet>
      <Link to="/" className="no-underline flex items-baseline gap-1.5 mb-3 select-none">
        <span className="text-3xl font-extrabold tracking-tight text-white">eazzio</span>
        <span className="text-sm font-bold tracking-wider uppercase" style={{ color: '#00d790' }}>TRAINING</span>
      </Link>
      <p className="text-sm text-slate-200 font-medium mb-6">Reset your password</p>

      <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-2xl p-8 space-y-4">
        {step === 1 && (
          <form onSubmit={requestOtp} className="space-y-4">
            <p className="text-xs text-slate-500 m-0">Enter your email address and we’ll send a 6-digit reset code.</p>
            <input type="email" required placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm" />
            {error && <div className="text-xs text-red-600 font-medium">{error}</div>}
            <button type="submit" disabled={loading} className="w-full py-3 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm border-0 cursor-pointer">
              {loading ? 'Sending...' : 'Send Reset Code →'}
            </button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleReset} className="space-y-3.5">
            {msg && <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">{msg}</div>}
            <input type="text" required maxLength={6} placeholder="6-digit reset code" value={otp} onChange={(e) => setOtp(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm" />
            <input type="password" required minLength={8} placeholder="New password (a, A, 1, @)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm" />
            <input type="password" required minLength={8} placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm" />
            {error && <div className="text-xs text-red-600 font-medium">{error}</div>}
            <button type="submit" disabled={loading} className="w-full py-3 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm border-0 cursor-pointer">
              {loading ? 'Resetting...' : 'Reset Password →'}
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="text-center space-y-4">
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">{msg}</div>
            <Link to="/client/login" className="inline-block w-full py-3 rounded-lg bg-blue-500 text-white font-semibold text-sm no-underline">
              Back to Sign In →
            </Link>
          </div>
        )}

        <div className="text-center pt-1">
          <Link to="/client/login" className="text-xs text-slate-500 hover:text-slate-800 no-underline">← Back to Login</Link>
        </div>
      </div>
    </div>
  );
}
