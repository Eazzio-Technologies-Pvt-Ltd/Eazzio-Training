const express = require('express');
const {
  submitInterest,
  listSessions,
  getSessionBySlug,
  submitEnquiry,
} = require('../controllers/trainingController');
const {
  createRegistration,
  verifyPayment,
  handleRazorpayWebhook,
} = require('../controllers/paymentController');
const { requireRole, requireAdmin } = require('../middleware/auth');
const adminController = require('../controllers/adminController');
const participantController = require('../controllers/participantController');
const certificateController = require('../controllers/certificateController');

const router = express.Router();

// In-memory sliding-window rate limiter: 10 requests per 5 min per IP
const rateStore = new Map();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_REQUESTS = 10;

function interestRateLimit(req, res, next) {
  const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
  const now = Date.now();
  const entry = rateStore.get(ip) || { count: 0, resetAt: now + WINDOW_MS };

  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + WINDOW_MS;
  }

  entry.count += 1;
  rateStore.set(ip, entry);

  if (entry.count > MAX_REQUESTS) {
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please try again after 5 minutes.',
    });
  }
  return next();
}

router.get('/sessions', listSessions);
router.get('/sessions/:slug', getSessionBySlug);
router.get('/services', adminController.listServices);
router.post('/interest', interestRateLimit, submitInterest);
router.post('/enquiries', interestRateLimit, submitEnquiry);
router.post('/registrations', interestRateLimit, createRegistration);
router.post('/payments/verify', interestRateLimit, verifyPayment);
router.post('/webhooks/razorpay', handleRazorpayWebhook);

// Client auth (signup & login for USER accounts)
router.post('/auth/signup', interestRateLimit, adminController.clientSignup);
router.post('/auth/login', interestRateLimit, adminController.login);
router.post('/auth/refresh', interestRateLimit, adminController.refreshSession);
router.post('/auth/logout', adminController.logoutSession);
router.post('/auth/forgot-password', interestRateLimit, adminController.forgotPassword);
router.post('/auth/reset-password', interestRateLimit, adminController.resetPassword);

// Client own bookings (strictly scoped to signed-in user's email)
router.get('/me/bookings', requireRole('USER', 'STAFF', 'ADMIN'), adminController.listMyBookings);
router.get('/me/appointments', requireRole('USER', 'STAFF', 'ADMIN'), adminController.listMyAppointments);
router.post('/me/appointments/:id/accept', requireRole('USER', 'STAFF', 'ADMIN'), adminController.acceptMyAppointment);
router.get('/me/appointments/:id/participants', requireRole('USER', 'STAFF', 'ADMIN'), participantController.listMyParticipants);
router.post('/me/appointments/:id/participants', requireRole('USER', 'STAFF', 'ADMIN'), participantController.addMyParticipant);
router.post('/me/appointments/:id/participants/bulk', requireRole('USER', 'STAFF', 'ADMIN'), participantController.bulkAddParticipants);
router.patch('/me/appointments/:id/participants/:pid', requireRole('USER', 'STAFF', 'ADMIN'), participantController.updateMyParticipant);
router.delete('/me/appointments/:id/participants/:pid', requireRole('USER', 'STAFF', 'ADMIN'), participantController.deleteMyParticipant);
router.get('/me/certificates', requireRole('USER', 'STAFF', 'ADMIN'), certificateController.listMyCertificates);
router.get('/me/vouchers', requireRole('USER', 'STAFF', 'ADMIN'), certificateController.listMyVouchers);
router.get('/certificates/verify/:code', certificateController.verifyCertificate);
router.patch('/me/profile', requireRole('USER', 'STAFF', 'ADMIN'), adminController.updateMyProfile);
router.delete('/me/account', requireRole('USER'), adminController.deleteMyAccount);

// Admin routes (STRICTLY ADMIN only — STAFF gets 403 on every admin API including export)
router.post('/admin/login', interestRateLimit, adminController.login);
router.get('/admin/sessions', requireRole('ADMIN'), adminController.listAllSessions);
router.post('/admin/sessions', requireRole('ADMIN'), adminController.createSession);
router.patch('/admin/sessions/:id', requireRole('ADMIN'), adminController.updateSession);
router.get('/admin/registrations', requireRole('ADMIN'), adminController.listRegistrations);
router.patch('/admin/registrations/:id/attendance', requireRole('ADMIN'), adminController.markAttendance);
router.get('/admin/leads', requireRole('ADMIN'), adminController.listLeads);
router.patch('/admin/leads/:id/workflow', requireRole('ADMIN'), adminController.updateLeadWorkflow);
router.get('/admin/export/:type', requireRole('ADMIN'), adminController.exportCsv);
router.get('/admin/staff', requireRole('ADMIN'), adminController.listStaff);
router.post('/admin/staff', requireRole('ADMIN'), adminController.addStaff);
router.patch('/admin/users/:id/active', requireRole('ADMIN'), adminController.toggleUserActive);
router.get('/admin/clients', requireRole('ADMIN'), adminController.listClients);
router.patch('/admin/sessions/:id/assign', requireRole('ADMIN'), adminController.assignStaff);
router.patch('/admin/sessions/:id/approve-completion', requireRole('ADMIN'), adminController.approveCompletion);
router.post('/admin/services', requireRole('ADMIN'), adminController.createService);
router.patch('/admin/services/:id', requireRole('ADMIN'), adminController.updateService);
router.delete('/admin/services/:id', requireRole('ADMIN'), adminController.deleteService);
router.get('/admin/participants', requireRole('ADMIN'), participantController.adminListParticipants);
router.patch('/admin/participants/:id/attendance', requireRole('ADMIN'), participantController.adminMarkAttendance);
router.get('/admin/participants/export', requireRole('ADMIN'), participantController.adminExportParticipantsCsv);
router.post('/admin/leads/:id/certificates/issue', requireRole('ADMIN'), certificateController.issueCertificates);

// Staff routes (assigned events & requests + mandatory completion photo upload)
router.get('/staff/sessions', requireAdmin, adminController.listAssignedSessions);
router.get('/staff/requests', requireAdmin, adminController.listAssignedRequests);
router.post('/staff/requests/:id/complete', requireAdmin, adminController.completeAssignedRequest);
router.post('/staff/sessions/:id/complete', requireAdmin, adminController.submitCompletion);

module.exports = router;
