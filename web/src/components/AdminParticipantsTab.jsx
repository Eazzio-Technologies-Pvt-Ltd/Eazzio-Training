import { useEffect, useState } from 'react';
import { Download, CheckCircle2, XCircle, Award } from 'lucide-react';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AdminParticipantsTab({ token, leads }) {
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = (leadId) => {
    setLoading(true);
    const qs = leadId ? `?leadId=${encodeURIComponent(leadId)}` : '';
    fetch(`${API_BASE}/api/v1/training/admin/participants${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => { if (d.success) setParticipants(d.participants || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(selectedLeadId); }, [selectedLeadId]);

  const markAttendance = async (id, attendance) => {
    const res = await fetch(`${API_BASE}/api/v1/training/admin/participants/${id}/attendance`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ attendance }),
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.message || 'Could not update attendance.'); return; }
    setParticipants((prev) => prev.map((p) => (p.id === id ? { ...p, attendance: data.participant.attendance } : p)));
    toast.success(`Marked ${attendance}`);
  };

  const exportCsv = async () => {
    const qs = selectedLeadId ? `?leadId=${encodeURIComponent(selectedLeadId)}` : '';
    const res = await fetch(`${API_BASE}/api/v1/training/admin/participants/export${qs}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'participants.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedLead = leads.find((l) => l.id === selectedLeadId);
  const issueCertificates = async () => {
    if (!selectedLeadId) return;
    const res = await fetch(`${API_BASE}/api/v1/training/admin/leads/${selectedLeadId}/certificates/issue`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) { toast.error(data.message || 'Could not issue certificates.'); return; }
    toast.success(`Issued ${data.issuedCount} new certificate(s) (${data.alreadyIssuedCount} already issued).`);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={selectedLeadId}
          onChange={(e) => setSelectedLeadId(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white min-w-[220px]"
        >
          <option value="">All Appointments</option>
          {leads.map((l) => (
            <option key={l.id} value={l.id}>
              {l.organisation || l.name} ({l.workflowStatus})
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-2">
          {selectedLead?.workflowStatus === 'COMPLETED' && (
            <button
              type="button"
              onClick={issueCertificates}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border-0 cursor-pointer"
              style={{ background: '#00d790', color: '#081538' }}
            >
              <Award size={14} /> Issue Certificates
            </button>
          )}
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold cursor-pointer hover:border-emerald-400"
          >
            <Download size={14} /> Export Participants CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-slate-500">Loading participants...</div>
      ) : participants.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">No participants submitted yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-3">Appointment</th>
                <th className="px-2.5 py-3">Participant</th>
                <th className="px-2.5 py-3">Email</th>
                <th className="px-2.5 py-3">Mobile</th>
                <th className="px-2.5 py-3">Attendance</th>
                <th className="px-2.5 py-3">Certificate</th>
                <th className="px-3 py-3">Mark</th>
              </tr>
            </thead>
            <tbody>
              {participants.map((p) => (
                <tr key={p.id} className="border-t border-slate-100">
                  <td className="px-3 py-3 text-xs font-semibold">{p.lead?.organisation || p.lead?.name}</td>
                  <td className="px-2.5 py-3 text-xs font-bold text-slate-900">{p.name}</td>
                  <td className="px-2.5 py-3 text-xs text-slate-600">{p.email}</td>
                  <td className="px-2.5 py-3 text-xs text-slate-500">{p.mobile || '—'}</td>
                  <td className="px-2.5 py-3">
                    <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${p.attendance === 'PRESENT' ? 'bg-emerald-50 text-emerald-700' : p.attendance === 'ABSENT' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-500'}`}>
                      {p.attendance}
                    </span>
                  </td>
                  <td className="px-2.5 py-3 text-xs">
                    {p.attendance === 'PRESENT' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold"><Award size={13} /> Eligible</span>
                    ) : (
                      <span className="text-slate-400">Not eligible</span>
                    )}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => markAttendance(p.id, 'PRESENT')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 text-[11px] font-bold cursor-pointer"
                    >
                      <CheckCircle2 size={12} /> Present
                    </button>
                    <button
                      type="button"
                      onClick={() => markAttendance(p.id, 'ABSENT')}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 text-[11px] font-bold cursor-pointer"
                    >
                      <XCircle size={12} /> Absent
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
