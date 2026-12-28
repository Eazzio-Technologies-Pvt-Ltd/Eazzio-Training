import { Link, Navigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ShieldCheck, Users, UserCircle2 } from 'lucide-react';

function getStoredUser() {
  try {
    const token = localStorage.getItem('et_token') || localStorage.getItem('et_admin_token');
    if (!token) return null;
    return JSON.parse(localStorage.getItem('et_user') || localStorage.getItem('et_admin_user') || 'null');
  } catch {
    return null;
  }
}

export default function LoginSelector() {
  const location = useLocation();
  const isSignup = location.pathname.endsWith('/signup');

  const user = getStoredUser();
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'STAFF') return <Navigate to="/staff/dashboard" replace />;
  if (user?.role === 'USER') return <Navigate to="/client/sessions" replace />;

  const choices = isSignup
    ? [
        { label: 'Client\nSign Up', to: '/client/signup', icon: UserCircle2, color: '#2563eb', bg: '#eff6ff' },
        { label: 'Staff\nLogin', to: '/staff/login', icon: Users, color: '#0d9488', bg: '#f0fdfa' },
        { label: 'Admin\nLogin', to: '/admin/login', icon: ShieldCheck, color: '#081538', bg: '#f1f5f9' },
      ]
    : [
        { label: 'Client\nLogin', to: '/client/login', icon: UserCircle2, color: '#2563eb', bg: '#eff6ff' },
        { label: 'Staff\nLogin', to: '/staff/login', icon: Users, color: '#0d9488', bg: '#f0fdfa' },
        { label: 'Admin\nLogin', to: '/admin/login', icon: ShieldCheck, color: '#081538', bg: '#f1f5f9' },
      ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 py-12 text-center">
      <Helmet>
        <title>{isSignup ? 'Sign Up' : 'Welcome Back'} | Eazzio Training</title>
      </Helmet>

      {/* Wordmark */}
      <Link to="/" className="no-underline flex flex-col items-center gap-1 mb-8 select-none">
        <span className="text-4xl font-extrabold tracking-tight" style={{ color: '#081538' }}>
          e<span style={{ color: '#00d790' }}>a</span>zzio
        </span>
        <span className="text-xs font-bold tracking-[0.22em] uppercase" style={{ color: '#00b87c' }}>
          Training Portal
        </span>
      </Link>

      <h1 className="text-3xl font-extrabold m-0" style={{ color: '#081538' }}>
        {isSignup ? 'Create Account' : 'Welcome Back'}
      </h1>
      <p className="text-sm text-slate-500 mt-2 mb-8">
        Select your account type to continue
      </p>

      {/* Minimal square role cards (mobile app style) */}
      <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-3 gap-4">
        {choices.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              className="bg-white rounded-2xl p-7 no-underline shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all flex flex-col items-center justify-center gap-4"
              style={{ border: `1pt solid ${item.color}` }}
            >
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center"
                style={{ background: item.bg, color: item.color }}
              >
                <Icon size={28} />
              </div>
              <span
                className="text-base font-bold leading-snug whitespace-pre-line"
                style={{ color: '#081538' }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col items-center gap-2 text-xs text-slate-500">
        {isSignup ? (
          <p className="m-0">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-600 no-underline hover:underline">
              Login here
            </Link>
          </p>
        ) : (
          <p className="m-0">
            New client?{' '}
            <Link to="/signup" className="font-semibold no-underline hover:underline" style={{ color: '#00875a' }}>
              Sign up here →
            </Link>
          </p>
        )}
        <Link to="/" className="text-slate-400 hover:text-slate-700 no-underline mt-1">
          ← Back to Home
        </Link>
      </div>

      <p className="mt-10 text-xs text-slate-400">
        v1.0.0 · Powered by Eazzio Technologies Pvt Ltd
      </p>
    </div>
  );
}
