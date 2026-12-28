import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { LogOut, UploadCloud, CheckCircle2, Briefcase, Calendar, Award, ExternalLink, Menu, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { authFetch } from '../utils/api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function StaffDashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem('et_token') || localStorage.getItem('et_admin_token') || '';
  const user = (() => {
    try { return JSON.parse(localStorage.getItem('et_user') || localStorage.getItem('et_admin_user') || 'null'); }
    catch { return null; }
  })();

  const initials = (user?.name || user?.email || 'ST')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const [tab, setTab] = useState('jobs');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [requests, setRequests] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [imageData, setImageData] = useState('');
  const [fileName, setFileName] = useState('');
  const [notes, setNotes] = useState('');
  const [activeId, setActiveId] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!token) { navigate('/staff/login'); return; }
    const fetchJson = async (url) => {
      const res = await authFetch(url);
      if (res.status === 401) throw new Error('SESSION_EXPIRED');
      return res.json();
    };
    Promise.all([
      fetchJson(`${API_BASE}/api/v1/training/staff/requests`),
      fetchJson(`${API_BASE}/api/v1/training/staff/sessions`),
    ])
      .then(([reqData, sessData]) => {
        if (reqData.success) setRequests(reqData.requests || []);
        if (sessData.success) setSessions(sessData.sessions || []);
      })
      .catch((error) => {
        if (error?.message === 'SESSION_EXPIRED') {
          localStorage.removeItem('et_token');
          localStorage.removeItem('et_user');
          localStorage.removeItem('et_admin_token');
          localStorage.removeItem('et_admin_user');
          localStorage.removeItem('et_refresh_token');
          toast.error('Your access has expired. Please log in again.');
          navigate('/staff/login', { replace: true });
        }
      });
  }, [token, navigate]);

  const handleLogout = () => {
    localStorage.removeItem('et_token');
    localStorage.removeItem('et_user');
    localStorage.removeItem('et_admin_token');
    localStorage.removeItem('et_admin_user');
    navigate('/');
  };

  const handleFile = (e) => {
    setErr('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setErr('Only JPG or PNG images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErr('Image must be 5 MB or smaller.');
      return;
    }
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setImageData(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const submitCompletion = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    if (!imageData) { setErr('Please select a JPG or PNG photo first.'); return; }
    const res = await fetch(`${API_BASE}/api/v1/training/staff/requests/${activeId}/complete`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ completionImage: imageData, workflowNotes: notes }),
    });
    const data = await res.json();
    if (!res.ok) { setErr(data.message || 'Failed to upload completion proof.'); return; }
    setRequests((prev) => prev.map((s) => (s.id === activeId ? data.lead : s)));
    setImageData('');
    setFileName('');
    setNotes('');
    setActiveId('');
    setMsg('Completion photo uploaded! Event marked as DELIVERED.');
  };

  const activeJobs = requests.filter((r) => r.workflowStatus !== 'DELIVERED' && r.workflowStatus !== 'COMPLETED' && r.workflowStatus !== 'CANCELLED');
  const completedJobs = requests.filter((r) => r.workflowStatus === 'DELIVERED' || r.workflowStatus === 'COMPLETED');

  const navItems = [
    { id: 'jobs', label: `Assigned Jobs (${activeJobs.length})`, icon: Briefcase },
    { id: 'sessions', label: `Sessions (${sessions.length})`, icon: Calendar },
    { id: 'completed', label: `Completed (${completedJobs.length})`, icon: Award },
  ];

  const pageTitle = tab === 'sessions' ? 'Assigned Sessions' : tab === 'completed' ? 'Completed Jobs' : 'Assigned Jobs';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Helmet><title>{pageTitle} | Eazzio Staff</title></Helmet>

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 shrink-0 text-white flex flex-col justify-between p-4 h-screen transition-transform duration-200 lg:sticky lg:top-0 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ background: '#081538' }}
      >
        <div>
          <div className="flex items-center justify-between px-2 pt-2 pb-6">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold tracking-tight">eazzio</span>
              <span className="text-[10px] font-bold tracking-wider uppercase" style={{ color: '#00d790' }}>STAFF</span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded-lg text-slate-300 hover:text-white bg-transparent border-0 cursor-pointer"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setTab(item.id); setSidebarOpen(false); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold border-0 cursor-pointer text-left transition-colors"
                  style={active ? { background: 'rgba(0,215,144,0.14)', color: '#00d790' } : { background: 'transparent', color: '#cbd5e1' }}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-white/10">
          <Link to="/" className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-slate-300 hover:text-white no-underline">
            <ExternalLink size={14} /> View Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/10 bg-transparent border-0 cursor-pointer text-left"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-600 bg-transparent border-0 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 m-0">{pageTitle}</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 hidden sm:inline">{user?.name || user?.email}</span>
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold text-white" style={{ background: '#081538' }}>
              {initials}
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-5">
          {tab === 'jobs' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500">Active Assigned Jobs</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{activeJobs.length}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500">Delivered / Completed</div>
                <div className="text-2xl font-extrabold text-emerald-600 mt-1">{completedJobs.length}</div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs text-slate-500">Assigned Sessions</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{sessions.length}</div>
              </div>
            </div>
          )}

          {msg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium">{msg}</div>}
          {err && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">{err}</div>}

          {tab === 'jobs' && (
            activeJobs.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center text-sm text-slate-500">
                No active jobs assigned to you right now.
              </div>
            ) : (
              <div className="space-y-4">
                {activeJobs.map((r) => (
                  <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex flex-wrap justify-between items-center gap-3">
                      <div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{r.workflowStatus}</span>
                        <h3 className="text-lg font-bold m-0 mt-1.5">{r.organisation || r.name}</h3>
                        <div className="text-xs text-slate-500 mt-0.5">{r.topic || r.interest} · {r.location || 'TBD'} · {r.mobile}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveId(activeId === r.id ? '' : r.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold border-0 cursor-pointer"
                        style={{ background: '#00d790', color: '#081538' }}
                      >
                        <UploadCloud size={16} /> Upload Photo
                      </button>
                    </div>

                    {activeId === r.id && (
                      <form onSubmit={submitCompletion} className="mt-4 pt-4 border-t border-slate-100 space-y-3">
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-sm font-semibold cursor-pointer">
                          <UploadCloud size={16} /> {fileName || 'Choose JPG / PNG (max 5 MB)'}
                          <input type="file" accept="image/jpeg,image/png" onChange={handleFile} className="hidden" />
                        </label>
                        {imageData && <img src={imageData} alt="Preview" className="w-40 h-28 object-cover rounded-lg border border-slate-200 block" />}
                        <textarea rows={2} placeholder="Delivery notes (optional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full p-2.5 rounded-lg border border-slate-300 text-sm" />
                        <button type="submit" className="px-5 py-2 rounded-lg text-sm font-bold border-0 cursor-pointer" style={{ background: '#081538', color: '#00d790' }}>
                          Submit &amp; Mark Delivered
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'sessions' && (
            sessions.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center text-sm text-slate-500">
                No scheduled sessions assigned to you yet.
              </div>
            ) : (
              <div className="space-y-4">
                {sessions.map((s) => (
                  <div key={s.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700">{s.status || 'SCHEDULED'}</span>
                      <h3 className="text-base font-bold m-0 mt-1.5">{s.title}</h3>
                      <div className="text-xs text-slate-500 mt-0.5">{s.mode} · {s.venue || 'Online'}</div>
                    </div>
                    <div className="text-xs text-slate-500">{s.startAt ? new Date(s.startAt).toLocaleDateString('en-IN') : 'TBD'}</div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'completed' && (
            completedJobs.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center text-sm text-slate-500">
                No completed jobs yet.
              </div>
            ) : (
              <div className="space-y-4">
                {completedJobs.map((r) => (
                  <div key={r.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">{r.workflowStatus}</span>
                      <h3 className="text-base font-bold m-0 mt-1.5">{r.organisation || r.name}</h3>
                      <div className="text-xs text-slate-500 mt-0.5">{r.topic || r.interest} · {r.location || 'TBD'} · {r.mobile}</div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 text-sm font-bold"><CheckCircle2 size={18} /> {r.workflowStatus}</span>
                  </div>
                ))}
              </div>
            )
          )}
        </main>
      </div>
    </div>
  );
}
