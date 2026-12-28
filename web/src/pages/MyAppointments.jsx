import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Calendar, MapPin, ArrowRight, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatInr } from '../utils/time';
import { authFetch } from '../utils/api';
import ParticipantsPanel from '../components/ParticipantsPanel';

const PARTICIPANT_STAGES = ['ACCEPTED', 'ADVANCE_PAID', 'TRAINER_ASSIGNED', 'DELIVERED', 'BALANCE_PAID', 'COMPLETED', 'CANCELLED'];

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function MyAppointments() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);

  const handleAccept = async (id) => {
    const token = localStorage.getItem('et_token');
    if (!token) return;
    setAcceptingId(id);
    try {
      const res = await authFetch(`${API_BASE}/api/v1/training/me/appointments/${id}/accept`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || 'Unable to accept quote.');
        return;
      }
      setAppointments((prev) => prev.map((item) => (item.id === id ? { ...item, workflowStatus: 'ACCEPTED' } : item)));
      toast.success('Quote accepted!');
    } catch {
      toast.error('Network error. Please try again.');
    } finally {
      setAcceptingId(null);
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('et_token');
    if (!token) { setLoading(false); return; }
    authFetch(`${API_BASE}/api/v1/training/me/appointments`)
      .then((r) => {
        if (r.status === 401) {
          localStorage.removeItem('et_token');
          localStorage.removeItem('et_refresh_token');
          localStorage.removeItem('et_user');
          toast.error('Your access has expired. Please log in again.');
          navigate('/client/login', { replace: true });
          return null;
        }
        return r.json();
      })
      .then((d) => { if (d?.success) setAppointments(d.appointments || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [navigate]);

  return (
    <div className="space-y-6">
      <Helmet><title>My Appointments | Eazzio Training</title></Helmet>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 m-0">My Appointments</h1>
          <p className="text-sm text-slate-500 mt-1 m-0">Track the live status of your training requests and quotes.</p>
        </div>
        <Link
          to="/client/book"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold no-underline"
          style={{ background: '#00d790', color: '#081538' }}
        >
          Book Appointment <ArrowRight size={15} />
        </Link>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">Loading your appointments...</div>
      ) : appointments.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-10 text-center text-sm text-slate-500">
          No appointments yet. Click <strong>Book Appointment</strong> to request your first session!
        </div>
      ) : (
        <div className="space-y-4">
          {appointments.map((a) => (
            <div key={a.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1.5">
                    {a.workflowStatus || 'REQUESTED'}
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 m-0">{a.organisation || a.name}</h3>
                  <p className="text-xs text-slate-600 m-0 mt-0.5">{a.topic || a.interest || 'Training Request'}</p>
                </div>
                <div className="text-right text-xs text-slate-500 space-y-0.5">
                  {a.location && <div className="inline-flex items-center gap-1"><MapPin size={13} /> {a.location}</div>}
                  {a.preferredDate && <div className="flex items-center justify-end gap-1"><Calendar size={13} /> {new Date(a.preferredDate).toLocaleDateString('en-IN')}</div>}
                </div>
              </div>

              {(a.quoteAmountPaise || a.advancePaidPaise || a.balancePaidPaise) && (
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="bg-slate-50 rounded-lg p-2"><div className="text-slate-400">Quote</div><div className="font-bold text-slate-900">{a.quoteAmountPaise ? formatInr(a.quoteAmountPaise) : '—'}</div></div>
                  <div className="bg-slate-50 rounded-lg p-2"><div className="text-slate-400">Advance</div><div className="font-bold text-slate-900">{a.advancePaidPaise ? formatInr(a.advancePaidPaise) : '—'}</div></div>
                  <div className="bg-slate-50 rounded-lg p-2"><div className="text-slate-400">Balance</div><div className="font-bold text-slate-900">{a.balancePaidPaise ? formatInr(a.balancePaidPaise) : '—'}</div></div>
                </div>
              )}

              {a.workflowNotes && (
                <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                  <strong>Note:</strong> {a.workflowNotes}
                </div>
              )}

              {a.workflowStatus === 'QUOTED' && (
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    disabled={acceptingId === a.id}
                    onClick={() => handleAccept(a.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer border-0 disabled:opacity-60"
                    style={{ background: '#00d790', color: '#081538' }}
                  >
                    <CheckCircle2 size={14} />
                    {acceptingId === a.id ? 'Accepting...' : 'Accept Quote'}
                  </button>
                </div>
              )}

              {PARTICIPANT_STAGES.includes(a.workflowStatus) && (
                <ParticipantsPanel leadId={a.id} status={a.workflowStatus} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
