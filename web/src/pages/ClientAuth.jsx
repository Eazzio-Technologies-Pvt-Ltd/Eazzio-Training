import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Eye, EyeOff } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function getPasswordStrength(pw) {
  if (!pw) return { label: '', color: '#e2e8f0', textColor: '#64748b', width: '0%', warning: '' };
  const lower = pw.toLowerCase();
  let hasSeq = false;
  for (let i = 0; i <= lower.length - 3; i += 1) {
    const a = lower.charCodeAt(i);
    const b = lower.charCodeAt(i + 1);
    const c = lower.charCodeAt(i + 2);
    const isAlnum = (x) => (x >= 48 && x <= 57) || (x >= 97 && x <= 122);
    if (isAlnum(a) && isAlnum(b) && isAlnum(c) && ((b === a + 1 && c === b + 1) || (b === a - 1 && c === b - 1))) {
      hasSeq = true;
      break;
    }
  }
  const missing = [];
  if (pw.length < 8) missing.push('8+ chars');
  if (!/[a-z]/.test(pw)) missing.push('a-z');
  if (!/[A-Z]/.test(pw)) missing.push('A-Z');
  if (!/[0-9]/.test(pw)) missing.push('0-9');
  if (!/[^A-Za-z0-9]/.test(pw)) missing.push('special char (@, #, !)');

  const score = 5 - missing.length;
  const warningParts = [];
  if (hasSeq) warningParts.push('no sequences (123, abc)');
  if (missing.length > 0) warningParts.push(`missing ${missing.join(', ')}`);
  const warning = warningParts.length > 0 ? `Not allowed: ${warningParts.join(' · ')}` : '';

  if (score === 5 && !hasSeq) {
    return { label: 'Best', color: '#16a34a', textColor: '#15803d', width: '100%', warning: '' };
  }
  if (score >= 3 && !hasSeq) {
    return { label: 'OK', color: '#eab308', textColor: '#a16207', width: '66%', warning };
  }
  return { label: 'Weak', color: '#ef4444', textColor: '#dc2626', width: '33%', warning };
}

export default function ClientAuth({ expectedRole = 'USER' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const isSignup = expectedRole === 'USER' && location.pathname.endsWith('/signup');

  const roleLabel = expectedRole === 'ADMIN' ? 'Admin' : expectedRole === 'STAFF' ? 'Staff' : 'Client';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = isSignup ? '/api/v1/training/auth/signup' : '/api/v1/training/auth/login';
      const body = isSignup
        ? {
            name,
            email,
            mobile: `${countryCode}${phone.replace(/[\s\-()]/g, '')}`,
            organisation,
            city,
            password,
            confirmPassword,
            consent,
          }
        : { email, password };
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Authentication failed.');
        return;
      }
      const userObj = data.user || data.admin;
      const role = userObj?.role;
      if (!isSignup && expectedRole && role !== expectedRole) {
        setError(`This account is not registered as ${roleLabel}. Please use the correct login screen.`);
        return;
      }
      localStorage.setItem('et_token', data.token);
      if (data.refreshToken) localStorage.setItem('et_refresh_token', data.refreshToken);
      localStorage.setItem('et_user', JSON.stringify(userObj));
      if (role === 'ADMIN' || role === 'STAFF') {
        localStorage.setItem('et_admin_token', data.token);
        localStorage.setItem('et_admin_user', JSON.stringify(userObj));
      }
      navigate(role === 'ADMIN' ? '/admin/dashboard' : role === 'STAFF' ? '/staff/dashboard' : '/client/sessions');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-4 py-10"
      style={{
        background: 'radial-gradient(circle at 50% 25%, #0e2a5c 0%, #071633 60%, #040d21 100%)',
      }}
    >
      <Helmet>
        <title>{isSignup ? 'Register' : 'Sign In'} | Eazzio Training</title>
      </Helmet>

      <Link to="/" className="no-underline flex items-baseline gap-1.5 mb-3 select-none">
        <span className="text-3xl font-extrabold tracking-tight text-white">eazzio</span>
        <span className="text-sm font-bold tracking-wider uppercase" style={{ color: '#00d790' }}>
          TRAINING
        </span>
      </Link>

      <p className="text-sm text-slate-200 font-medium mb-6">
        {isSignup ? 'Create your Client account' : `${roleLabel} sign in`}
      </p>

      <form
        onSubmit={handleSubmit}
        className={`w-full ${isSignup ? 'max-w-[500px] p-6 space-y-3' : 'max-w-[440px] p-8 space-y-4'} bg-white rounded-2xl shadow-2xl`}
      >
        {isSignup && (
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Full Name *</label>
            <input
              type="text"
              required
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">Email Address *</label>
          <input
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>

        {isSignup && (
          <>
            <div>
              <label className="block text-sm font-semibold text-slate-800 mb-1.5">Mobile Number *</label>
              <div className="grid grid-cols-[110px_1fr] gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="px-2.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 bg-white"
                >
                  <option value="+91">+91 (IN)</option>
                  <option value="+1">+1 (US)</option>
                  <option value="+44">+44 (UK)</option>
                  <option value="+971">+971 (UAE)</option>
                  <option value="+65">+65 (SG)</option>
                </select>
                <input
                  type="tel"
                  required
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">College / Company</label>
                <input
                  type="text"
                  placeholder="Optional"
                  value={organisation}
                  onChange={(e) => setOrganisation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-1.5">City</label>
                <input
                  type="text"
                  placeholder="e.g. Jamshedpur"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-semibold text-slate-800 mb-1.5">Password *</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={isSignup ? 8 : 6}
              placeholder={isSignup ? 'Min 8 chars (a, A, 1, @)' : 'Enter password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 pr-10 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 bg-transparent border-0 cursor-pointer p-0"
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          {!isSignup && expectedRole === 'USER' && (
            <div className="text-right mt-1.5">
              <Link to="/client/forgot-password" className="text-xs font-medium text-blue-600 hover:underline no-underline">
                Forgot password?
              </Link>
            </div>
          )}
          {isSignup && (
            <div className="mt-2">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-slate-500">
                  Min 8 chars, a-z, A-Z, 0-9, special char, no sequences (123, abc).
                </span>
                {password && (
                  <span className="font-bold ml-2 shrink-0" style={{ color: getPasswordStrength(password).textColor }}>
                    {getPasswordStrength(password).label}
                  </span>
                )}
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: getPasswordStrength(password).width,
                    backgroundColor: getPasswordStrength(password).color,
                  }}
                />
              </div>
              {password && getPasswordStrength(password).warning && (
                <p className="mt-1.5 text-[11px] text-red-600 font-semibold">
                  {getPasswordStrength(password).warning}
                </p>
              )}
            </div>
          )}
        </div>

        {isSignup && (
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Confirm Password *</label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>
        )}

        {isSignup && (
          <label className="flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>I agree to the terms and consent to Eazzio Training storing my details for bookings and updates.</span>
          </label>
        )}

        {error && (
          <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-lg bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer border-0"
        >
          {loading ? 'Please wait...' : isSignup ? 'Create Account →' : 'Sign In →'}
        </button>

        {expectedRole === 'USER' && (
          <div className="text-center text-sm text-slate-500 pt-1">
            {isSignup ? (
              <>
                Already have an account?{' '}
                <Link to="/login" className="text-blue-600 font-semibold hover:underline">
                  Sign in here
                </Link>
              </>
            ) : (
              <>
                Don&apos;t have an account?{' '}
                <Link to="/client/signup" className="text-blue-600 font-semibold hover:underline">
                  Register here
                </Link>
              </>
            )}
          </div>
        )}
        <div className="text-center pt-1">
          <Link to="/login" className="text-xs text-slate-400 hover:text-slate-700 no-underline">
            ← Switch account type
          </Link>
        </div>
      </form>

      <p className="mt-6 text-xs text-slate-400">
        Eazzio Training · Made by Eazzio Technologies Pvt Ltd
      </p>
    </div>
  );
}
