import { useEffect, useState } from 'react';
import { Users, Plus, Trash2, Upload, Download, Pencil, Check, X, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function parseCsvLine(line) {
  const fields = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i += 1; }
      else if (ch === '"') { inQuotes = false; }
      else { cur += ch; }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  fields.push(cur.trim());
  return fields;
}

function parseCsvText(raw) {
  const text = String(raw || '').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return [];
  const start = lines[0].toLowerCase().includes('email') ? 1 : 0;
  return lines.slice(start).map((line) => {
    const parts = parseCsvLine(line);
    return { name: parts[0] || '', email: parts[1] || '', mobile: parts[2] || '' };
  });
}

export default function ParticipantsPanel({ leadId, status }) {
  const [participants, setParticipants] = useState([]);
  const [limit, setLimit] = useState(null);
  const [editable, setEditable] = useState(false);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', mobile: '' });
  const [csvFailures, setCsvFailures] = useState([]);
  const [expanded, setExpanded] = useState(true);

  const token = localStorage.getItem('et_token');

  const load = () => {
    if (!token) { setLoading(false); return; }
    fetch(`${API_BASE}/api/v1/training/me/appointments/${leadId}/participants`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) {
          const list = d.participants || [];
          const lim = d.limit ?? null;
          setParticipants(list);
          setLimit(lim);
          setEditable(Boolean(d.editable));
          // Auto-collapse into one compact option once all participants are added
          if (lim && lim > 0 && list.length >= lim) setExpanded(false);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [leadId, status]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!consent) { toast.error('Please confirm participants agreed to share their details.'); return; }
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/training/me/appointments/${leadId}/participants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name, email, mobile, consent }),
      });
      const data = await res.json();
      if (!res.ok) { toast.error(data.message || 'Could not add participant.'); return; }
      setParticipants((prev) => [...prev, data.participant]);
      setName(''); setEmail(''); setMobile('');
      toast.success('Participant added');
    } catch {
      toast.error('Network error.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (pid) => {
    const res = await fetch(`${API_BASE}/api/v1/training/me/appointments/${leadId}/participants/${pid}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.message || 'Could not remove.'); return; }
    setParticipants((prev) => prev.filter((p) => p.id !== pid));
    toast.success('Participant removed');
  };

  const saveEdit = async (pid) => {
    const res = await fetch(`${API_BASE}/api/v1/training/me/appointments/${leadId}/participants/${pid}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(editForm),
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.message || 'Could not update.'); return; }
    setParticipants((prev) => prev.map((p) => (p.id === pid ? data.participant : p)));
    setEditingId(null);
    toast.success('Participant updated');
  };

  const downloadSampleCsv = () => {
    const sample = 'name,email,mobile\nRavi Kumar,ravi@example.com,+919876543210\nAnita Singh,anita@example.com,\n';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'participants-sample.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!consent) { toast.error('Check the consent box before uploading CSV.'); return; }
    const text = await file.text();
    const rows = parseCsvText(text);
    if (rows.length === 0) { toast.error('CSV file is empty.'); return; }
    if (rows.length > 500) { toast.error('CSV upload is limited to 500 rows per file.'); return; }
    const res = await fetch(`${API_BASE}/api/v1/training/me/appointments/${leadId}/participants/bulk`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ rows, consent: true }),
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.message || 'CSV upload failed.'); return; }
    setParticipants((prev) => [...prev, ...(data.added || [])]);
    setCsvFailures(data.failed || []);
    toast.success(`Added ${(data.added || []).length} participant(s)${data.failed?.length ? `, ${data.failed.length} failed` : ''}.`);
  };

  if (loading) return <div className="pt-3 border-t border-slate-100 text-xs text-slate-400">Loading participants...</div>;

  const limitMissing = !limit || limit <= 0;
  const full = !limitMissing && participants.length >= limit;

  return (
    <div className="pt-4 mt-3 border-t border-slate-100 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800">
          <Users size={15} className="text-emerald-600" />
          Participants
          <span className={`ml-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${full ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}`}>
            {participants.length} / {limitMissing ? 'Not set' : limit}{full ? ' · Complete' : ''}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!editable && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
              <Lock size={12} /> Read-only ({status})
            </span>
          )}
          {participants.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-[11px] font-semibold text-slate-700 cursor-pointer hover:border-emerald-400"
            >
              {expanded ? 'Hide list' : `Show list (${participants.length})`}
            </button>
          )}
        </div>
      </div>

      {!expanded && full && (
        <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          All {participants.length} participants are added. Click <strong>Show list ({participants.length})</strong> to view or edit.
        </div>
      )}

      {expanded && editable && limitMissing && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Headcount limit is not set on this quote yet. Please ask the admin to set it before adding participants.
        </div>
      )}

      {expanded && editable && !limitMissing && !full && (
        <form onSubmit={handleAdd} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input required placeholder="Full Name *" value={name} onChange={(e) => setName(e.target.value)} disabled={full} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white disabled:opacity-60" />
            <input required type="email" placeholder="Email *" value={email} onChange={(e) => setEmail(e.target.value)} disabled={full} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white disabled:opacity-60" />
            <input placeholder="Mobile (optional)" value={mobile} onChange={(e) => setMobile(e.target.value)} disabled={full} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs bg-white disabled:opacity-60" />
          </div>
          <label className="flex items-start gap-2 text-[11px] text-slate-600 cursor-pointer">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
            <span>I confirm these participants agreed to share their details for attendance and certificates.</span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={saving || full} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold border-0 cursor-pointer disabled:opacity-50" style={{ background: '#00d790', color: '#081538' }}>
              <Plus size={13} /> {full ? 'Limit Reached' : saving ? 'Adding...' : 'Add Participant'}
            </button>
            <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer hover:border-emerald-400">
              <Upload size={13} /> Upload CSV
              <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="hidden" />
            </label>
            <button type="button" onClick={downloadSampleCsv} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-transparent border-0 text-xs font-semibold text-blue-600 cursor-pointer hover:underline">
              <Download size={13} /> Sample CSV
            </button>
          </div>
        </form>
      )}

      {csvFailures.length > 0 && (() => {
        const limitFailures = csvFailures.filter((f) => String(f.reason).startsWith('Limit reached'));
        const dupFailures = csvFailures.filter((f) => String(f.reason) === 'Duplicate email.');
        const otherFailures = csvFailures.filter(
          (f) => !String(f.reason).startsWith('Limit reached') && String(f.reason) !== 'Duplicate email.'
        );
        return (
          <div className="text-xs bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 space-y-1">
            {limitFailures.length > 0 && (
              <div className="font-semibold">
                {limitFailures.length} extra row{limitFailures.length > 1 ? 's were' : ' was'} skipped because you selected a limit of <strong>{limit}</strong> participant{limit > 1 ? 's' : ''} for this event.
              </div>
            )}
            {dupFailures.length > 0 && (
              <div className="font-semibold text-amber-700">
                {dupFailures.length} duplicate email{dupFailures.length > 1 ? 's were' : ' was'} already in this list and skipped.
              </div>
            )}
            {otherFailures.length > 0 && (
              <div className="space-y-0.5 pt-1 text-red-700">
                <div className="font-bold">Invalid rows ({otherFailures.length}):</div>
                {otherFailures.slice(0, 5).map((f, i) => (
                  <div key={i}>Row {f.row} ({f.email}): {f.reason}</div>
                ))}
                {otherFailures.length > 5 && (
                  <div className="italic">+ {otherFailures.length - 5} more invalid row(s).</div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {expanded && participants.length > 0 && (
        <div className="space-y-1.5">
          {participants.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs">
              {editingId === p.id ? (
                <div className="flex-1 flex flex-wrap gap-1.5">
                  <input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="px-2 py-1 rounded border border-slate-300 text-xs" />
                  <input value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} className="px-2 py-1 rounded border border-slate-300 text-xs" />
                  <input value={editForm.mobile} onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })} className="px-2 py-1 rounded border border-slate-300 text-xs" />
                  <button type="button" onClick={() => saveEdit(p.id)} className="p-1 text-emerald-600 bg-transparent border-0 cursor-pointer"><Check size={14} /></button>
                  <button type="button" onClick={() => setEditingId(null)} className="p-1 text-slate-400 bg-transparent border-0 cursor-pointer"><X size={14} /></button>
                </div>
              ) : (
                <>
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900">{p.name}</span>
                    <span className="text-slate-500 ml-2">{p.email}</span>
                    {p.mobile && <span className="text-slate-400 ml-2">{p.mobile}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.attendance === 'PRESENT' ? 'bg-emerald-50 text-emerald-700' : p.attendance === 'ABSENT' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
                      {p.attendance}
                    </span>
                    {editable && (
                      <>
                        <button type="button" onClick={() => { setEditingId(p.id); setEditForm({ name: p.name, email: p.email, mobile: p.mobile || '' }); }} className="p-1 text-slate-500 hover:text-slate-800 bg-transparent border-0 cursor-pointer" title="Edit"><Pencil size={13} /></button>
                        <button type="button" onClick={() => handleDelete(p.id)} className="p-1 text-red-500 hover:text-red-700 bg-transparent border-0 cursor-pointer" title="Delete"><Trash2 size={13} /></button>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
