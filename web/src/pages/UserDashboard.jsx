import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { LayoutDashboard, Calendar, Award, Ticket, ArrowRight } from 'lucide-react';
import { formatIstAndLocal } from '../utils/time';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function UserDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('et_token');
    if (!token) { setLoading(false); return; }
    fetch(`${API_BASE}/api/v1/training/me/bookings`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setBookings(d.bookings || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const upcomingCount = bookings.filter((b) => b.session?.status !== 'COMPLETED').length;
  const completedCount = bookings.filter((b) => b.session?.status === 'COMPLETED').length;
  const voucherCount = bookings.filter((b) => b.voucher && !b.voucher.redeemed).length;

  return (
    <div className="space-y-6">
      <Helmet><title>Dashboard | Eazzio Training</title></Helmet>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Upcoming Bookings', value: String(upcomingCount), icon: Calendar, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Completed Events', value: String(completedCount), icon: LayoutDashboard, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Active Vouchers', value: String(voucherCount), icon: Ticket, color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Certificates', value: String(completedCount), icon: Award, color: 'text-indigo-600', bg: 'bg-indigo-50' },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between shadow-sm">
              <div>
                <div className="text-xs font-medium text-slate-500">{stat.label}</div>
                <div className="text-2xl font-extrabold text-slate-900 mt-1">{stat.value}</div>
              </div>
              <div className={`w-11 h-11 rounded-xl ${stat.bg} ${stat.color} flex items-center justify-center`}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 m-0">My Bookings</h2>
            <Link to="/client/sessions" className="text-sm font-semibold text-blue-600 hover:underline no-underline">
              View all services →
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading your bookings...</div>
          ) : bookings.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              No bookings yet. Schedule a custom training appointment or browse upcoming services.
            </div>
          ) : (
            <div className="space-y-3">
              {bookings.map((b) => {
                const time = formatIstAndLocal(b.session?.startAt);
                return (
                  <div key={b.id} className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{b.session?.title || 'Training Session'}</div>
                      <div className="text-xs text-slate-500 mt-0.5">Ref: {b.bookingRef} · {time.ist}</div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                      {b.paymentStatus}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 m-0 mb-2">Book Custom Training</h2>
            <p className="text-sm text-slate-500 leading-relaxed m-0">
              Request a webinar, college seminar, or corporate AI &amp; automation sprint priced for
              Jamshedpur, Ranchi, or Live Online.
            </p>
          </div>
          <Link
            to="/client/book"
            className="mt-6 w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-bold no-underline"
            style={{ background: '#00d790', color: '#081538' }}
          >
            Book Appointment <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}
