import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import { Camera, Save, CheckCircle2, Trash2 } from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ClientProfile() {
  const navigate = useNavigate();
  const stored = (() => {
    try { return JSON.parse(localStorage.getItem('et_user') || 'null') || {}; } catch { return {}; }
  })();

  const [name, setName] = useState(stored.name || '');
  const [email] = useState(stored.email || '');
  const [mobile, setMobile] = useState(stored.mobile || '');
  const [organisation, setOrganisation] = useState(stored.organisation || '');
  const [city, setCity] = useState(stored.city || '');
  const [avatar, setAvatar] = useState(stored.avatarUrl || '');
  const [saved, setSaved] = useState(false);

  const initials = (name || email || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      toast.error('Please choose an image smaller than 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setAvatar(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const updated = { ...stored, name, mobile, organisation, city, avatarUrl: avatar };
    localStorage.setItem('et_user', JSON.stringify(updated));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    window.dispatchEvent(new Event('et_profile_updated'));
  };

  const handleDeleteAccount = async () => {
    const ok = window.confirm('Are you sure you want to permanently delete your account? This cannot be undone.');
    if (!ok) return;
    const token = localStorage.getItem('et_token');
    const res = await fetch(`${API_BASE}/api/v1/training/me/account`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      localStorage.removeItem('et_token');
      localStorage.removeItem('et_user');
      localStorage.removeItem('et_refresh_token');
      navigate('/');
    } else {
      toast.error('Unable to delete account right now.');
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Helmet><title>My Profile | Eazzio Training</title></Helmet>

      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 m-0">My Profile</h1>
        <p className="text-sm text-slate-500 mt-1 m-0">Update your profile picture and personal details.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center gap-5 pb-5 border-b border-slate-100">
          {avatar ? (
            <img src={avatar} alt="Profile" className="w-20 h-20 rounded-full object-cover border-2 border-emerald-400" />
          ) : (
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-extrabold"
              style={{ background: '#081538', color: '#00d790' }}
            >
              {initials}
            </div>
          )}
          <div className="space-y-2">
            <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 cursor-pointer">
              <Camera size={16} /> Upload Photo
              <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
            </label>
            <div className="text-xs text-slate-400">JPG or PNG, max 1 MB.</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
            Full Name
            <input value={name} onChange={(e) => setName(e.target.value)} required className="p-2.5 rounded-lg border border-slate-300 font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
            Email (read-only)
            <input value={email} disabled className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
            Mobile Number
            <input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+91 9876543210" className="p-2.5 rounded-lg border border-slate-300 font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-800">
            City
            <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g. Jamshedpur" className="p-2.5 rounded-lg border border-slate-300 font-normal" />
          </label>
          <label className="grid gap-1.5 text-sm font-semibold text-slate-800 sm:col-span-2">
            College / Company
            <input value={organisation} onChange={(e) => setOrganisation(e.target.value)} placeholder="Optional" className="p-2.5 rounded-lg border border-slate-300 font-normal" />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg font-bold text-sm border-0 cursor-pointer"
            style={{ background: '#00d790', color: '#081538' }}
          >
            <Save size={16} /> Save Changes
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
              <CheckCircle2 size={16} /> Profile updated!
            </span>
          )}
        </div>
      </form>

      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-red-800 m-0">Danger Zone</h2>
          <p className="text-xs text-red-700 m-0 mt-1">Permanently delete your account. This action cannot be undone.</p>
        </div>
        <button
          type="button"
          onClick={handleDeleteAccount}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold border-0 cursor-pointer"
        >
          <Trash2 size={15} /> Delete Account
        </button>
      </div>
    </div>
  );
}
