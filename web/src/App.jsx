import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import WhatsAppButton from './components/WhatsAppButton';
import ErrorBoundary from './components/ErrorBoundary';
import { ClientVouchers, ClientCertificates } from './pages/ClientEmptyPages';

const Training = lazy(() => import('./pages/Training'));
const Sessions = lazy(() => import('./pages/Sessions'));
const SessionDetail = lazy(() => import('./pages/SessionDetail'));
const Corporate = lazy(() => import('./pages/Corporate'));
const BookingSuccess = lazy(() => import('./pages/BookingSuccess'));
const Terms = lazy(() => import('./pages/Terms'));
const Admin = lazy(() => import('./pages/Admin'));
const StaffDashboard = lazy(() => import('./pages/StaffDashboard'));
const UserDashboard = lazy(() => import('./pages/UserDashboard'));
const ClientAuth = lazy(() => import('./pages/ClientAuth'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const LoginSelector = lazy(() => import('./pages/LoginSelector'));
const ClientLayout = lazy(() => import('./components/ClientLayout'));
const ClientProfile = lazy(() => import('./pages/ClientProfile'));
const MyAppointments = lazy(() => import('./pages/MyAppointments'));
const NotFound = lazy(() => import('./pages/NotFound'));
const VerifyCertificate = lazy(() => import('./pages/VerifyCertificate'));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="et-spinner" aria-label="Loading page" />
    </div>
  );
}

function getStoredUser() {
  try {
    const token = localStorage.getItem('et_token') || localStorage.getItem('et_admin_token');
    if (!token) return null;
    return JSON.parse(localStorage.getItem('et_user') || localStorage.getItem('et_admin_user') || 'null');
  } catch {
    return null;
  }
}

function homeForRole(role) {
  if (role === 'ADMIN') return '/admin/dashboard';
  if (role === 'STAFF') return '/staff/dashboard';
  if (role === 'USER') return '/client/dashboard';
  return '/login';
}

function RoleRoute({ allowed, children }) {
  const user = getStoredUser();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowed.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />;
  return children;
}

function PublicSessionsGate() {
  const user = getStoredUser();
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'STAFF') return <Navigate to="/staff/dashboard" replace />;
  if (user?.role === 'USER') return <Navigate to="/client/sessions" replace />;
  return <Navigate to="/login" replace />;
}

function FloatingWhatsApp() {
  const { pathname } = useLocation();
  const hide = ['/login', '/signup', '/admin', '/staff', '/client'].some((p) => pathname.startsWith(p));
  return hide ? null : <WhatsAppButton />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000 }} />
      <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Training />} />
        <Route path="/sessions" element={<PublicSessionsGate />} />
        <Route path="/sessions/:slug" element={<SessionDetail />} />
        <Route path="/corporate" element={<Corporate />} />
        <Route path="/booking/success" element={<BookingSuccess />} />
        <Route path="/verify" element={<VerifyCertificate />} />
        <Route path="/verify/:code" element={<VerifyCertificate />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Terms />} />
        <Route path="/refund-policy" element={<Terms />} />

        {/* Login / Signup selector & role-specific login screens */}
        <Route path="/login" element={<LoginSelector />} />
        <Route path="/signup" element={<LoginSelector />} />
        <Route path="/admin/login" element={<ClientAuth expectedRole="ADMIN" />} />
        <Route path="/staff/login" element={<ClientAuth expectedRole="STAFF" />} />
        <Route path="/client/login" element={<ClientAuth expectedRole="USER" />} />
        <Route path="/client/signup" element={<ClientAuth expectedRole="USER" />} />
        <Route path="/client/forgot-password" element={<ForgotPassword />} />

        {/* Nested Client area with shared navy sidebar & top bar (USER only) */}
        <Route path="/client" element={<RoleRoute allowed={['USER']}><ClientLayout /></RoleRoute>}>
          <Route index element={<Navigate to="/client/dashboard" replace />} />
          <Route path="dashboard" element={<UserDashboard />} />
          <Route path="sessions" element={<Sessions embedded />} />
          <Route path="sessions/:slug" element={<SessionDetail />} />
          <Route path="book" element={<Corporate embedded />} />
          <Route path="appointments" element={<MyAppointments />} />
          <Route path="vouchers" element={<ClientVouchers />} />
          <Route path="certificates" element={<ClientCertificates />} />
          <Route path="profile" element={<ClientProfile />} />
        </Route>

        {/* Admin & Staff dashboards (strict role isolation) */}
        <Route path="/admin/*" element={<RoleRoute allowed={['ADMIN']}><Admin /></RoleRoute>} />
        <Route path="/staff/*" element={<RoleRoute allowed={['STAFF']}><StaffDashboard /></RoleRoute>} />

        {/* 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
      </ErrorBoundary>
      <FloatingWhatsApp />
    </BrowserRouter>
  );
}
