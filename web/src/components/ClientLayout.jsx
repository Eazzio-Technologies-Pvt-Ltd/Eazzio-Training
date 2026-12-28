import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Briefcase,
  Award,
  Ticket,
  LogOut,
  ArrowRight,
  Menu,
  X,
} from 'lucide-react';

export default function ClientLayout() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const token = localStorage.getItem('et_token');
  const readUser = () => {
    try { return JSON.parse(localStorage.getItem('et_user') || 'null'); } catch { return null; }
  };
  const [user, setUser] = useState(readUser);

  useEffect(() => {
    const sync = () => setUser(readUser());
    window.addEventListener('et_profile_updated', sync);
    return () => window.removeEventListener('et_profile_updated', sync);
  }, []);

  if (!token || !user) return <Navigate to="/login" replace />;

  const handleLogout = () => {
    localStorage.removeItem('et_token');
    localStorage.removeItem('et_user');
    localStorage.removeItem('et_admin_token');
    localStorage.removeItem('et_admin_user');
    navigate('/');
  };

  const initials = (user?.name || user?.email || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { to: '/client/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/client/sessions', label: 'Browse Services', icon: Calendar },
    { to: '/client/book', label: 'Book Appointment', icon: Briefcase },
    { to: '/client/appointments', label: 'My Appointments', icon: Calendar },
    { to: '/client/vouchers', label: 'Vouchers', icon: Ticket },
    { to: '/client/certificates', label: 'Certificates', icon: Award },
  ];

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 flex flex-col justify-between text-slate-200 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        style={{ background: '#081538' }}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
            <Link to="/client/dashboard" className="no-underline flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold tracking-tight text-white">eazzio</span>
              <span className="text-[11px] font-bold tracking-wider uppercase" style={{ color: '#00d790' }}>TRAINING</span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-slate-400 hover:text-white bg-transparent border-0 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="p-4 space-y-1.5 text-sm font-medium">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-lg no-underline transition-colors"
                  style={({ isActive }) =>
                    isActive
                      ? { background: 'rgba(0,215,144,0.14)', color: '#00d790' }
                      : { color: '#cbd5e1' }
                  }
                >
                  <Icon size={18} /> {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white text-sm font-medium bg-transparent border-0 cursor-pointer"
          >
            <LogOut size={18} /> Logout
          </button>
          <div className="mt-3 px-3.5 text-[11px] text-slate-500">
            Made by Eazzio Technologies Pvt Ltd
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 bg-transparent border-0 cursor-pointer"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-lg font-bold text-slate-900 m-0">
              Welcome, {user?.name || 'Learner'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/client/book"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 no-underline"
            >
              Book Appointment <ArrowRight size={15} />
            </Link>
            <Link
              to="/client/profile"
              title="Edit Profile"
              className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold overflow-hidden no-underline border border-emerald-400/40"
              style={{ background: '#081538', color: '#00d790' }}
            >
              {user?.avatarUrl ? (
                <img src={user.avatarUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                initials
              )}
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
