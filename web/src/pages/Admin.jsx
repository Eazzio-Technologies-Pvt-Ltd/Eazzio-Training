import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import {
  LogOut, Download, Calendar, Users, FileSpreadsheet,
  Plus, Menu, X, Briefcase, UserCog, UserCheck, Phone, Pencil, Lock,
} from 'lucide-react';
import { formatInr } from '../utils/time';
import Modal from '../components/Modal';
import AdminParticipantsTab from '../components/AdminParticipantsTab';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const STAGES = ['REQUESTED', 'QUOTED', 'ACCEPTED', 'ADVANCE_PAID', 'TRAINER_ASSIGNED', 'DELIVERED', 'BALANCE_PAID', 'COMPLETED', 'CANCELLED'];

export default function Admin() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [token, setToken] = useState(() => localStorage.getItem('et_admin_token') || '');
  const [admin] = useState(() => {
    try { return JSON.parse(localStorage.getItem('et_admin_user') || 'null'); } catch { return null; }
  });
  const [tab, setTab] = useState('leads');
  const [sessions, setSessions] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [leads, setLeads] = useState([]);
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [clients, setClients] = useState([]);
  const [clientSearch, setClientSearch] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    serviceId: '', title: '', track: 'WEBINAR', mode: 'ONLINE', venue: '',
    description: '', startAt: '', priceInr: '199', capacity: '50', status: 'PUBLISHED',
  });
  const [createMsg, setCreateMsg] = useState('');

  const [staffForm, setStaffForm] = useState({ name: '', email: '', mobile: '', password: '', staffType: 'TRAINER', role: 'STAFF' });
  const [editingStaff, setEditingStaff] = useState(null);
  const [showAddStaff, setShowAddStaff] = useState(false);
  const [setupLink, setSetupLink] = useState('');
  const [staffMsg, setStaffMsg] = useState('');

  const [editingLead, setEditingLead] = useState(null);
  const [leadForm, setLeadForm] = useState({ perHeadInr: '', headcount: '', quoteInr: '', advanceInr: '', balanceInr: '', assignedStaffId: '', workflowNotes: '', workflowStatus: 'REQUESTED' });
  const [editingService, setEditingService] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [svcForm, setSvcForm] = useState({ name: '', section: 'businesses', sectionTitle: 'FOR BUSINESSES', summary: '', price: 'Quoted on request', duration: '', action: 'request' });

  useEffect(() => {
    if (!token) { navigate('/admin/login'); return; }
    const headers = { Authorization: `Bearer ${token}` };
    const fetchJson = async (url, opts) => {
      const res = await fetch(url, opts);
      if (res.status === 401) throw new Error('SESSION_EXPIRED');
      return res.json();
    };
    Promise.all([
      fetchJson(`${API_BASE}/api/v1/training/admin/sessions`, { headers }),
      fetchJson(`${API_BASE}/api/v1/training/admin/registrations`, { headers }),
      fetchJson(`${API_BASE}/api/v1/training/admin/leads`, { headers }),
      fetchJson(`${API_BASE}/api/v1/training/admin/staff`, { headers }),
      fetchJson(`${API_BASE}/api/v1/training/admin/clients`, { headers }),
      fetch(`${API_BASE}/api/v1/training/services`).then((r) => r.json()),
    ])
      .then(([sData, rData, lData, stData, cData, svcData]) => {
        if (sData.success) setSessions(sData.sessions || []);
        if (rData.success) setRegistrations(rData.registrations || []);
        if (lData.success) setLeads(lData.leads || []);
        if (stData.success) setStaffList(stData.staff || []);
        if (cData.success) setClients(cData.clients || []);
        if (svcData.success) setServices(svcData.services || []);
      })
      .catch((err) => {
        if (err?.message === 'SESSION_EXPIRED') {
          localStorage.removeItem('et_admin_token');
          localStorage.removeItem('et_admin_user');
          localStorage.removeItem('et_token');
          localStorage.removeItem('et_user');
          toast.error('Your access has expired. Please log in again.');
          setToken('');
          navigate('/admin/login', { replace: true });
        }
      });
  }, [token, navigate]);

  const handleLogout = () => {
    const refreshToken = localStorage.getItem('et_refresh_token');
    if (refreshToken) {
      fetch(`${API_BASE}/api/v1/training/auth/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    localStorage.removeItem('et_admin_token');
    localStorage.removeItem('et_admin_user');
    localStorage.removeItem('et_token');
    localStorage.removeItem('et_user');
    localStorage.removeItem('et_refresh_token');
    setToken('');
    navigate('/');
  };

  const handleAssignStaff = async (sessionId, staffId) => {
    if (!staffId) return;
    const res = await fetch(`${API_BASE}/api/v1/training/admin/sessions/${sessionId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ staffId }),
    });
    const data = await res.json();
    if (data.success) setSessions((prev) => prev.map((x) => (x.id === sessionId ? data.session : x)));
  };

  const handleApproveCompletion = async (sessionId) => {
    const res = await fetch(`${API_BASE}/api/v1/training/admin/sessions/${sessionId}/approve-completion`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (data.success) setSessions((prev) => prev.map((x) => (x.id === sessionId ? data.session : x)));
  };

  const handleLeadWorkflow = async (leadId, workflowStatus) => {
    const lead = leads.find((l) => l.id === leadId);
    // Open the Edit modal automatically when moving to a stage that needs data
    if (lead && ['QUOTED', 'ADVANCE_PAID', 'TRAINER_ASSIGNED', 'BALANCE_PAID'].includes(workflowStatus)) {
      setEditingLead(lead);
      setLeadForm({
        perHeadInr: '',
        headcount: lead.teamSize || '',
        quoteInr: lead.quoteAmountPaise ? String(lead.quoteAmountPaise / 100) : '',
        advanceInr: lead.advancePaidPaise ? String(lead.advancePaidPaise / 100) : '',
        balanceInr: lead.balancePaidPaise ? String(lead.balancePaidPaise / 100) : '',
        assignedStaffId: lead.assignedStaffId || '',
        workflowNotes: lead.workflowNotes || '',
        workflowStatus,
      });
      return;
    }
    const res = await fetch(`${API_BASE}/api/v1/training/admin/leads/${leadId}/workflow`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ workflowStatus }),
    });
    const data = await res.json();
    if (data.success) { setLeads((prev) => prev.map((l) => (l.id === leadId ? data.lead : l))); toast.success('Stage updated'); }
    else toast.error(data.message || 'Could not update stage.');
  };

  const openLeadEditor = (l) => {
    setEditingLead(l);
    setLeadForm({
      perHeadInr: '',
      headcount: l.teamSize || '',
      quoteInr: l.quoteAmountPaise ? String(l.quoteAmountPaise / 100) : '',
      advanceInr: l.advancePaidPaise ? String(l.advancePaidPaise / 100) : '',
      balanceInr: l.balancePaidPaise ? String(l.balancePaidPaise / 100) : '',
      assignedStaffId: l.assignedStaffId || '',
      workflowNotes: l.workflowNotes || '',
      workflowStatus: l.workflowStatus || 'REQUESTED',
    });
  };

  const recalcQuote = (perHead, count) => {
    const p = Number(perHead);
    const c = Number(count);
    if (p > 0 && c > 0) {
      const totalPaise = Math.round(p * 100) * c;
      const advPaise = Math.round(totalPaise / 2);
      const balPaise = totalPaise - advPaise;
      setLeadForm((prev) => ({
        ...prev,
        perHeadInr: perHead,
        headcount: count,
        quoteInr: (totalPaise / 100).toFixed(2),
        advanceInr: (advPaise / 100).toFixed(2),
        balanceInr: (balPaise / 100).toFixed(2),
      }));
    } else {
      setLeadForm((prev) => ({ ...prev, perHeadInr: perHead, headcount: count }));
    }
  };

  const saveLeadEdit = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/v1/training/admin/leads/${editingLead.id}/workflow`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        workflowStatus: leadForm.workflowStatus,
        quotedHeadcount: leadForm.headcount ? Number(leadForm.headcount) : undefined,
        quoteAmountPaise: leadForm.quoteInr ? Math.round(Number(leadForm.quoteInr) * 100) : undefined,
        advancePaidPaise: leadForm.advanceInr ? Math.round(Number(leadForm.advanceInr) * 100) : undefined,
        balancePaidPaise: leadForm.balanceInr ? Math.round(Number(leadForm.balanceInr) * 100) : undefined,
        assignedStaffId: leadForm.assignedStaffId || null,
        workflowNotes: leadForm.workflowNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.message || 'Could not save request.'); return; }
    setLeads((prev) => prev.map((x) => (x.id === editingLead.id ? data.lead : x)));
    setEditingLead(null);
    toast.success('Request saved');
  };

  const openServiceEditor = (svc) => {
    if (svc) {
      setEditingService(svc);
      setSvcForm({ name: svc.name, section: svc.section, sectionTitle: svc.sectionTitle, summary: svc.summary, price: svc.price, duration: svc.duration || '', action: svc.action });
    } else {
      setEditingService({ id: 'new' });
      setSvcForm({ name: '', section: 'businesses', sectionTitle: 'FOR BUSINESSES', summary: '', price: 'Quoted on request', duration: '', action: 'request' });
    }
  };

  const saveServiceEdit = async (e) => {
    e.preventDefault();
    const isNew = editingService.id === 'new';
    const url = isNew ? `${API_BASE}/api/v1/training/admin/services` : `${API_BASE}/api/v1/training/admin/services/${editingService.id}`;
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(svcForm),
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.message || 'Could not save service.'); return; }
    if (isNew) setServices((prev) => [data.service, ...prev]);
    else setServices((prev) => prev.map((x) => (x.id === editingService.id ? data.service : x)));
    setEditingService(null);
    toast.success(isNew ? 'Service added' : 'Service updated');
  };

  const toggleServiceActive = async (svc) => {
    const res = await fetch(`${API_BASE}/api/v1/training/admin/services/${svc.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isActive: !svc.isActive }),
    });
    const data = await res.json();
    if (data.success) setServices((prev) => prev.map((x) => (x.id === svc.id ? data.service : x)));
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    setStaffMsg(''); setSetupLink('');
    const res = await fetch(`${API_BASE}/api/v1/training/admin/staff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(staffForm),
    });
    const data = await res.json();
    if (!res.ok) { setStaffMsg(data.message || 'Could not add staff.'); return; }
    setStaffList((prev) => [data.staff, ...prev]);
    setSetupLink(data.setupLink || '');
    setStaffForm({ name: '', email: '', mobile: '' });
  };

  const toggleUserActive = async (u, listType) => {
    const next = !(u.isActive !== false);
    const res = await fetch(`${API_BASE}/api/v1/training/admin/users/${u.id}/active`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ isActive: next }),
    });
    const data = await res.json();
    if (data.success) {
      if (listType === 'staff') setStaffList((prev) => prev.map((x) => (x.id === u.id ? { ...x, isActive: data.user.isActive } : x)));
      else setClients((prev) => prev.map((x) => (x.id === u.id ? { ...x, isActive: data.user.isActive } : x)));
    }
  };

  const toggleStatus = async (s) => {
    const next = s.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    const res = await fetch(`${API_BASE}/api/v1/training/admin/sessions/${s.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: next }),
    });
    const data = await res.json();
    if (data.success) setSessions((prev) => prev.map((x) => (x.id === s.id ? data.session : x)));
  };

  const handleCreateSession = async (e) => {
    e.preventDefault();
    setCreateMsg('');
    const slug = `${form.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString().slice(-4)}`;
    const startDate = new Date(form.startAt);
    const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000);
    const res = await fetch(`${API_BASE}/api/v1/training/admin/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        serviceId: form.serviceId || null,
        title: form.title,
        slug,
        track: form.track,
        mode: form.mode,
        venue: form.venue || null,
        description: form.description || form.title,
        startAt: startDate.toISOString(),
        endAt: endDate.toISOString(),
        pricePaise: Math.round(Number(form.priceInr || 0) * 100),
        capacity: Number(form.capacity || 50),
        status: form.status,
      }),
    });
    const data = await res.json();
    if (!res.ok) { setCreateMsg(data.message || 'Could not add session.'); return; }
    setSessions((prev) => [data.session, ...prev]);
    setShowCreate(false);
    setTab('sessions');
    setForm({ serviceId: '', title: '', track: 'WEBINAR', mode: 'ONLINE', venue: '', description: '', startAt: '', priceInr: '199', capacity: '50', status: 'PUBLISHED' });
  };

  const downloadCsv = async (type) => {
    const res = await fetch(`${API_BASE}/api/v1/training/admin/export/${type}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredClients = clientSearch.trim()
    ? clients.filter((c) => `${c.name} ${c.email} ${c.organisation || ''}`.toLowerCase().includes(clientSearch.trim().toLowerCase()))
    : clients;

  const scheduledSessions = leads.filter((l) =>
    ['ACCEPTED', 'ADVANCE_PAID', 'TRAINER_ASSIGNED', 'DELIVERED', 'BALANCE_PAID', 'COMPLETED'].includes(l.workflowStatus)
  );

  const initials = (admin?.name || 'AD').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900">
      <Helmet><title>Admin Dashboard | Eazzio Training</title></Helmet>
      {sidebarOpen && <div className="fixed inset-0 bg-black/40 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 shrink-0 flex flex-col justify-between text-slate-200 transition-transform duration-200 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{ background: '#081538' }}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-white/10">
            <Link to="/admin/dashboard" className="no-underline flex items-baseline gap-1.5">
              <span className="text-xl font-extrabold tracking-tight text-white">eazzio</span>
              <span className="text-[11px] font-bold tracking-wider uppercase" style={{ color: '#00d790' }}>ADMIN</span>
            </Link>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-400 bg-transparent border-0 cursor-pointer"><X size={20} /></button>
          </div>

          <nav className="p-4 space-y-1.5 text-sm font-medium">
            {[
              { id: 'leads', label: `Requests (${leads.length})`, icon: FileSpreadsheet },
              { id: 'services', label: `Services (${services.length})`, icon: Briefcase },
              { id: 'sessions', label: `Sessions (${sessions.length})`, icon: Calendar },
              { id: 'staff', label: `Staff (${staffList.length})`, icon: UserCog },
              { id: 'clients', label: `Clients (${clients.length})`, icon: UserCheck },
              { id: 'registrations', label: `Registrations (${registrations.length})`, icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setTab(item.id); setSidebarOpen(false); }}
                  className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg border-0 cursor-pointer text-left transition-colors"
                  style={active ? { background: 'rgba(0,215,144,0.14)', color: '#00d790' } : { background: 'transparent', color: '#cbd5e1' }}
                >
                  <Icon size={18} /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-2">
          <Link to="/" className="block px-3.5 py-2 text-xs text-slate-400 hover:text-white no-underline">View Public Site →</Link>
          <button type="button" onClick={handleLogout} className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-slate-300 hover:bg-white/10 text-sm font-medium bg-transparent border-0 cursor-pointer">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-1.5 rounded-lg text-slate-600 bg-transparent border-0 cursor-pointer"><Menu size={20} /></button>
            <h1 className="text-lg font-bold text-slate-900 m-0 capitalize">{tab === 'leads' ? 'Requests' : tab}</h1>
          </div>
          <div className="flex items-center gap-3">
            {tab === 'sessions' && (
              <button type="button" onClick={() => setShowCreate((v) => !v)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold border-0 cursor-pointer" style={{ background: '#00d790', color: '#081538' }}>
                <Plus size={16} /> {showCreate ? 'Close' : 'Add Session'}
              </button>
            )}
            <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: '#081538', color: '#00d790' }}>{initials}</div>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {tab === 'leads' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Requests', value: leads.length, icon: FileSpreadsheet, bg: 'bg-emerald-50', color: 'text-emerald-600' },
                { label: 'Services', value: services.length, icon: Briefcase, bg: 'bg-amber-50', color: 'text-amber-600' },
                { label: 'Sessions', value: scheduledSessions.length, icon: Calendar, bg: 'bg-blue-50', color: 'text-blue-600' },
                { label: 'Staff / Clients', value: `${staffList.length} / ${clients.length}`, icon: Users, bg: 'bg-indigo-50', color: 'text-indigo-600' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between shadow-sm">
                    <div>
                      <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                      <div className="text-xl font-extrabold text-slate-900 mt-1">{stat.value}</div>
                    </div>
                    <div className={`w-10 h-10 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center`}><Icon size={18} /></div>
                  </div>
                );
              })}
            </div>
          )}

          {showCreate && (
            <form onSubmit={handleCreateSession} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select value={form.serviceId} onChange={(e) => {
                const svc = services.find((s) => s.id === e.target.value);
                setForm({ ...form, serviceId: e.target.value, title: svc ? svc.name : form.title, description: svc ? svc.summary : form.description });
              }} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white sm:col-span-3">
                <option value="">Link to Service (optional)</option>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.sectionTitle})</option>)}
              </select>
              <input required placeholder="Session Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm" />
              <select value={form.track} onChange={(e) => setForm({ ...form, track: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white"><option value="WEBINAR">WEBINAR</option><option value="SEMINAR">SEMINAR</option><option value="CORPORATE">CORPORATE</option></select>
              <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white"><option value="ONLINE">ONLINE</option><option value="ONSITE">ONSITE</option><option value="HYBRID">HYBRID</option></select>
              <input required type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm" />
              <input required type="number" min="0" step="0.01" placeholder="Fee (INR)" value={form.priceInr} onChange={(e) => setForm({ ...form, priceInr: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm" />
              <input required type="number" min="1" placeholder="Seats" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm" />
              <input required placeholder="Short Description *" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm sm:col-span-2" />
              <button type="submit" className="py-2.5 rounded-lg font-bold text-sm border-0 cursor-pointer" style={{ background: '#00d790', color: '#081538' }}>Save &amp; Publish</button>
              {createMsg && <div className="text-xs text-red-600 sm:col-span-3">{createMsg}</div>}
            </form>
          )}

          {(tab === 'leads' || tab === 'registrations') && (
            <div className="flex flex-wrap justify-end gap-2">
              {tab === 'registrations' && <button type="button" onClick={() => downloadCsv('registrations')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold cursor-pointer"><Download size={14} /> Export Registrations</button>}
              {tab === 'leads' && <button type="button" onClick={() => downloadCsv('leads')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold cursor-pointer"><Download size={14} /> Export Requests</button>}
            </div>
          )}

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto shadow-sm">
            {tab === 'leads' && (
              <div className="p-4 space-y-4">
                {editingLead && (
                  <Modal title={`Edit Request: ${editingLead.organisation || editingLead.name}`} onClose={() => setEditingLead(null)}>
                    <form onSubmit={saveLeadEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="grid gap-1 text-xs font-semibold text-emerald-700">Per-Head Price (₹)<input type="number" min="0" step="0.01" placeholder="e.g. 750.50" value={leadForm.perHeadInr} onChange={(e) => recalcQuote(e.target.value, leadForm.headcount)} className="p-2.5 rounded-lg border border-emerald-300 text-sm bg-emerald-50/40 font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-emerald-700">Participants<input type="number" min="1" step="1" placeholder="e.g. 10" value={leadForm.headcount} onChange={(e) => recalcQuote(leadForm.perHeadInr, e.target.value)} className="p-2.5 rounded-lg border border-emerald-300 text-sm bg-emerald-50/40 font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">Quote Total (₹)<input type="number" min="0" step="0.01" placeholder="Auto-calculated" value={leadForm.quoteInr} onChange={(e) => setLeadForm({ ...leadForm, quoteInr: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">Advance 50% (₹)<input type="number" min="0" step="0.01" placeholder="Auto-calculated" value={leadForm.advanceInr} onChange={(e) => setLeadForm({ ...leadForm, advanceInr: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">Balance 50% (₹)<input type="number" min="0" step="0.01" placeholder="Auto-calculated" value={leadForm.balanceInr} onChange={(e) => setLeadForm({ ...leadForm, balanceInr: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">Assign Trainer<select value={leadForm.assignedStaffId} onChange={(e) => setLeadForm({ ...leadForm, assignedStaffId: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal"><option value="">Unassigned</option>{staffList.map((st) => <option key={st.id} value={st.id}>{st.name} ({st.role})</option>)}</select></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600 sm:col-span-2">Stage<select value={leadForm.workflowStatus} onChange={(e) => setLeadForm({ ...leadForm, workflowStatus: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal">{STAGES.map((st) => <option key={st} value={st}>{st}</option>)}</select></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600 sm:col-span-2">Notes<textarea rows={2} value={leadForm.workflowNotes} onChange={(e) => setLeadForm({ ...leadForm, workflowNotes: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setEditingLead(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm bg-white cursor-pointer">Cancel</button>
                        <button type="submit" className="px-5 py-2 rounded-lg font-bold text-sm border-0 cursor-pointer" style={{ background: '#00d790', color: '#081538' }}>Save Changes</button>
                      </div>
                    </form>
                  </Modal>
                )}
                {/* Mobile card view (< 768px) */}
                <div className="md:hidden space-y-3">
                  {leads.map((l) => {
                    const locked = l.workflowStatus === 'COMPLETED' || l.workflowStatus === 'CANCELLED';
                    return (
                      <div key={l.id} className="border border-slate-200 rounded-xl p-3.5 bg-white space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-bold text-sm text-slate-900 truncate">{l.organisation || l.name}</div>
                            <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                              <Phone size={11} className="shrink-0" />
                              <span className="truncate">{l.name} · {l.mobile}</span>
                            </div>
                          </div>
                          {locked ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-[10px] font-bold text-slate-500 shrink-0">
                              <Lock size={10} /> Locked
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openLeadEditor(l)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer bg-white shrink-0"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                          )}
                        </div>
                        <div className="text-xs text-slate-700 leading-relaxed">{l.topic || l.interest || '—'}</div>
                        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                          <div className="bg-slate-50 rounded-lg p-2">
                            <div className="text-slate-400">Quote</div>
                            <div className="font-bold text-slate-900">{l.quoteAmountPaise ? formatInr(l.quoteAmountPaise) : '—'}</div>
                          </div>
                          <div className="bg-slate-50 rounded-lg p-2">
                            <div className="text-slate-400">Advance</div>
                            <div className="font-bold text-slate-900">{l.advancePaidPaise ? formatInr(l.advancePaidPaise) : '—'}</div>
                          </div>
                          <div className="bg-slate-50 rounded-lg p-2">
                            <div className="text-slate-400">Balance</div>
                            <div className="font-bold text-slate-900">{l.balancePaidPaise ? formatInr(l.balancePaidPaise) : '—'}</div>
                          </div>
                        </div>
                        <select
                          value={l.workflowStatus || 'REQUESTED'}
                          disabled={locked}
                          onChange={(e) => handleLeadWorkflow(l.id, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white disabled:opacity-60"
                        >
                          {STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop table view (>= 768px) */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead><tr className="bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="px-3 py-3 whitespace-nowrap">Organisation</th><th className="px-2.5 py-3 whitespace-nowrap">Contact</th><th className="px-2.5 py-3">Service / Requirement</th><th className="px-2.5 py-3 whitespace-nowrap">Quote</th><th className="px-2.5 py-3 whitespace-nowrap">Advance</th><th className="px-2.5 py-3 whitespace-nowrap">Balance</th><th className="px-2.5 py-3 whitespace-nowrap">Stage</th><th className="px-3 py-3 whitespace-nowrap">Action</th></tr></thead>
                    <tbody>
                      {leads.map((l) => {
                        const locked = l.workflowStatus === 'COMPLETED' || l.workflowStatus === 'CANCELLED';
                        return (
                          <tr key={l.id} className="border-t border-slate-100">
                            <td className="px-3 py-3 font-semibold whitespace-nowrap">{l.organisation || l.name}</td>
                            <td className="px-2.5 py-3 whitespace-nowrap"><div className="font-medium">{l.name}</div><div className="text-xs text-slate-500">{l.mobile}</div></td>
                            <td className="px-2.5 py-3 text-xs text-slate-700 max-w-[200px]">{l.topic || l.interest || '—'}</td>
                            <td className="px-2.5 py-3 whitespace-nowrap">{l.quoteAmountPaise ? formatInr(l.quoteAmountPaise) : '—'}</td>
                            <td className="px-2.5 py-3 whitespace-nowrap">{l.advancePaidPaise ? formatInr(l.advancePaidPaise) : '—'}</td>
                            <td className="px-2.5 py-3 whitespace-nowrap">{l.balancePaidPaise ? formatInr(l.balancePaidPaise) : '—'}</td>
                            <td className="px-2.5 py-3 whitespace-nowrap"><select value={l.workflowStatus || 'REQUESTED'} disabled={locked} onChange={(e) => handleLeadWorkflow(l.id, e.target.value)} className="px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white disabled:opacity-60">{STAGES.map((st) => <option key={st} value={st}>{st}</option>)}</select></td>
                            <td className="px-3 py-3 whitespace-nowrap">
                              {locked ? (
                                <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-slate-500">Locked</span>
                              ) : (
                                <button type="button" onClick={() => openLeadEditor(l)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer bg-white hover:border-emerald-400">Edit</button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'services' && (
              <div className="p-4 space-y-4">
                <div className="flex justify-end">
                  <button type="button" onClick={() => openServiceEditor(null)} className="px-3.5 py-2 rounded-lg font-bold text-xs border-0 cursor-pointer" style={{ background: '#00d790', color: '#081538' }}>+ Add Service</button>
                </div>
                {editingService && (
                  <Modal title={editingService.id === 'new' ? 'Add New Service' : `Edit Service: ${editingService.name}`} onClose={() => setEditingService(null)}>
                    <form onSubmit={saveServiceEdit} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="grid gap-1 text-xs font-semibold text-slate-600 sm:col-span-2">Service Name *<input required value={svcForm.name} onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">Price *<input required placeholder="e.g. ₹199 per head" value={svcForm.price} onChange={(e) => setSvcForm({ ...svcForm, price: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">Duration<input placeholder="e.g. Half day" value={svcForm.duration} onChange={(e) => setSvcForm({ ...svcForm, duration: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600 sm:col-span-2">Action<select value={svcForm.action} onChange={(e) => setSvcForm({ ...svcForm, action: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal"><option value="request">request</option><option value="book">book</option></select></label>
                      <label className="grid gap-1 text-xs font-semibold text-slate-600 sm:col-span-2">Short Summary *<textarea required rows={2} value={svcForm.summary} onChange={(e) => setSvcForm({ ...svcForm, summary: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" /></label>
                      <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => setEditingService(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm bg-white cursor-pointer">Cancel</button>
                        <button type="submit" className="px-5 py-2 rounded-lg font-bold text-sm border-0 cursor-pointer" style={{ background: '#00d790', color: '#081538' }}>Save Service</button>
                      </div>
                    </form>
                  </Modal>
                )}
                <table className="w-full border-collapse text-sm">
                  <thead><tr className="bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="p-3.5">Service</th><th>Section</th><th>Price</th><th>Action</th><th className="p-3.5">Manage</th></tr></thead>
                  <tbody>
                    {services.map((s) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className="p-3.5 font-semibold">{s.name}</td>
                        <td className="text-xs text-slate-600">{s.sectionTitle}</td>
                        <td className="text-xs">{s.price}</td>
                        <td className="text-xs uppercase">{s.action}</td>
                        <td className="p-3.5 flex gap-2">
                          <button type="button" onClick={() => openServiceEditor(s)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer bg-white">Edit</button>
                          <button type="button" onClick={() => toggleServiceActive(s)} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer bg-white">{s.isActive ? 'Deactivate' : 'Activate'}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'sessions' && (
              <div className="p-4">
                {scheduledSessions.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    No confirmed client appointments yet. Accepted requests will appear here automatically.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                          <th className="px-3 py-3 whitespace-nowrap">Client / Org</th>
                          <th className="px-2.5 py-3">Service / Requirement</th>
                          <th className="px-2.5 py-3 whitespace-nowrap">Date</th>
                          <th className="px-2.5 py-3 whitespace-nowrap">Venue</th>
                          <th className="px-2.5 py-3 whitespace-nowrap">Quote</th>
                          <th className="px-2.5 py-3 whitespace-nowrap">Trainer</th>
                          <th className="px-2.5 py-3 whitespace-nowrap">Status</th>
                          <th className="px-3 py-3 whitespace-nowrap">Proof</th>
                        </tr>
                      </thead>
                      <tbody>
                        {scheduledSessions.map((l) => {
                          const trainer = staffList.find((st) => st.id === l.assignedStaffId);
                          return (
                            <tr key={l.id} className="border-t border-slate-100">
                              <td className="px-3 py-3 whitespace-nowrap">
                                <div className="font-semibold text-slate-900">{l.organisation || l.name}</div>
                                <div className="text-xs text-slate-500">{l.name} · {l.mobile}</div>
                              </td>
                              <td className="px-2.5 py-3 text-xs text-slate-700 max-w-[220px]">{l.topic || l.interest || '—'}</td>
                              <td className="px-2.5 py-3 text-xs whitespace-nowrap">{l.preferredDate ? new Date(l.preferredDate).toLocaleDateString('en-IN') : 'TBD'}</td>
                              <td className="px-2.5 py-3 text-xs whitespace-nowrap">{l.location || 'Online'}</td>
                              <td className="px-2.5 py-3 text-xs font-semibold whitespace-nowrap">{l.quoteAmountPaise ? formatInr(l.quoteAmountPaise) : '—'}</td>
                              <td className="px-2.5 py-3 text-xs whitespace-nowrap">{trainer ? trainer.name : 'Unassigned'}</td>
                              <td className="px-2.5 py-3 whitespace-nowrap">
                                <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">{l.workflowStatus}</span>
                              </td>
                              <td className="px-3 py-3 whitespace-nowrap">
                                {l.completionImage ? (
                                  <button type="button" onClick={() => setPreviewImage(l.completionImage)} className="text-blue-600 text-xs font-semibold hover:underline bg-transparent border-0 cursor-pointer p-0">View Photo</button>
                                ) : <span className="text-slate-400 text-xs">—</span>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {tab === 'staff' && (
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 m-0">Staff Members</h3>
                    <p className="text-xs text-slate-500 m-0">Add trainers or coordinators and manage access.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setEditingStaff(null); setStaffForm({ name: '', email: '', mobile: '', password: '', staffType: 'TRAINER', role: 'STAFF' }); setStaffMsg(''); setSetupLink(''); setShowAddStaff(true); }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold text-sm border-0 cursor-pointer"
                    style={{ background: '#00d790', color: '#081538' }}
                  >
                    <Plus size={16} /> Add Staff
                  </button>
                </div>
                {setupLink && (
                  <div className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-lg border border-emerald-200 break-all">
                    Password setup link: <strong>{setupLink}</strong>
                  </div>
                )}
                {showAddStaff && (
                  <Modal open={showAddStaff} title={editingStaff ? 'Edit Staff Member' : 'Add New Staff Member'} onClose={() => { setShowAddStaff(false); setEditingStaff(null); }}>
                    <form
                      onSubmit={async (e) => {
                        if (!editingStaff) {
                          await handleAddStaff(e);
                          return;
                        }
                        e.preventDefault();
                        setStaffMsg('');
                        const res = await fetch(`${API_BASE}/api/v1/training/admin/staff/${editingStaff.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({
                            name: staffForm.name,
                            mobile: staffForm.mobile,
                            staffType: staffForm.staffType,
                            role: staffForm.role,
                            ...(staffForm.password ? { password: staffForm.password } : {}),
                          }),
                        });
                        const d = await res.json().catch(() => ({}));
                        if (res.ok && d.success) {
                          toast.success('Staff updated!');
                          setShowAddStaff(false);
                          setEditingStaff(null);
                          loadAll();
                        } else {
                          setStaffMsg(d.message || 'Unable to update staff.');
                        }
                      }}
                      className="grid gap-3.5"
                    >
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">
                        Full Name *
                        <input required placeholder="e.g. Priya Sharma" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" />
                      </label>
                      {!editingStaff && (
                        <label className="grid gap-1 text-xs font-semibold text-slate-600">
                          Email *
                          <input required type="email" placeholder="staff@eazzio.com" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" />
                        </label>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="grid gap-1 text-xs font-semibold text-slate-600">
                          Staff Type *
                          <select value={staffForm.staffType} onChange={(e) => setStaffForm({ ...staffForm, staffType: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal">
                            <option value="TRAINER">Trainer</option>
                            <option value="COORDINATOR">Coordinator</option>
                          </select>
                        </label>
                        <label className="grid gap-1 text-xs font-semibold text-slate-600">
                          Mobile
                          <input placeholder="+91 9876543210" value={staffForm.mobile} onChange={(e) => setStaffForm({ ...staffForm, mobile: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" />
                        </label>
                      </div>
                      {editingStaff && (
                        <label className="grid gap-1 text-xs font-semibold text-slate-600">
                          Access Role
                          <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal">
                            <option value="STAFF">STAFF</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </label>
                      )}
                      <label className="grid gap-1 text-xs font-semibold text-slate-600">
                        {editingStaff ? 'New Password (optional, min 8 chars)' : 'Password * (min 8 chars)'}
                        <input required={!editingStaff} type="password" minLength={8} placeholder={editingStaff ? 'Leave blank to keep current' : 'Set login password'} value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="p-2.5 rounded-lg border border-slate-300 text-sm bg-white font-normal" />
                      </label>
                      {staffMsg && <div className="text-xs text-red-600">{staffMsg}</div>}
                      {setupLink && (
                        <div className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200 break-all">
                          Password setup link: <strong>{setupLink}</strong>
                        </div>
                      )}
                      <div className="flex justify-end gap-2 pt-2">
                        <button type="button" onClick={() => { setShowAddStaff(false); setEditingStaff(null); }} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold bg-white cursor-pointer">Cancel</button>
                        <button type="submit" className="px-4 py-2 rounded-lg font-bold text-sm border-0 cursor-pointer" style={{ background: '#00d790', color: '#081538' }}>{editingStaff ? 'Update Staff' : 'Save Staff'}</button>
                      </div>
                    </form>
                  </Modal>
                )}
                <table className="w-full border-collapse text-sm">
                  <thead><tr className="bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="p-3">Name</th><th>Email</th><th>Role</th><th className="p-3">Actions</th></tr></thead>
                  <tbody>
                    {staffList.map((st) => (
                      <tr key={st.id} className="border-t border-slate-100">
                        <td className="p-3 font-semibold">{st.name}</td><td>{st.email}</td><td>{st.role}{st.organisation ? ` · ${st.organisation}` : ''}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingStaff(st);
                                setStaffMsg('');
                                setSetupLink('');
                                setStaffForm({
                                  name: st.name || '',
                                  email: st.email || '',
                                  mobile: st.mobile || '',
                                  password: '',
                                  staffType: st.organisation === 'Coordinator' ? 'COORDINATOR' : 'TRAINER',
                                  role: st.role || 'STAFF',
                                });
                                setShowAddStaff(true);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer bg-white"
                            >
                              <Pencil size={12} /> Edit
                            </button>
                            <button type="button" onClick={() => toggleUserActive(st, 'staff')} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer bg-white">
                              {st.isActive === false ? 'Enable' : 'Disable'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'clients' && (
              <div className="p-5 space-y-4">
                <input placeholder="Search clients by name, email, or organisation..." value={clientSearch} onChange={(e) => setClientSearch(e.target.value)} className="w-full sm:w-80 p-2.5 rounded-lg border border-slate-300 text-sm" />
                <table className="w-full border-collapse text-sm">
                  <thead><tr className="bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="p-3">Name</th><th>Email</th><th>Organisation</th><th>City</th><th className="p-3">Status</th></tr></thead>
                  <tbody>
                    {filteredClients.map((c) => (
                      <tr key={c.id} className="border-t border-slate-100">
                        <td className="p-3 font-semibold">{c.name}</td><td>{c.email}</td><td>{c.organisation || '—'}</td><td>{c.city || '—'}</td>
                        <td className="p-3">
                          <button type="button" onClick={() => toggleUserActive(c, 'clients')} className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer bg-white">
                            {c.isActive === false ? 'Enable' : 'Disable'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === 'registrations' && (
              <AdminParticipantsTab token={token} leads={leads} />
            )}
          </div>
        </main>
      </div>
      {previewImage && (
        <Modal title="Completion Proof Photo" onClose={() => setPreviewImage(null)}>
          <div className="space-y-3 text-center">
            <img src={previewImage} alt="Completion proof" className="max-h-[65vh] w-auto mx-auto rounded-lg border border-slate-200 object-contain" />
            <div className="flex justify-end">
              <button type="button" onClick={() => setPreviewImage(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white cursor-pointer">Close</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
