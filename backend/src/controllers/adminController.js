const { prisma } = require('../lib/prisma');
const {
  verifyPassword,
  signToken,
  generateRefreshToken,
  hashRefreshToken,
} = require('../middleware/auth');

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getPrisma() {
  return prisma;
}

function csvEscape(value) {
  const s = value == null ? '' : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

// POST /api/v1/training/admin/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }
    const db = getPrisma();
    const admin = await db.adminUser.findUnique({
      where: { email: String(email).trim().toLowerCase() },
    });
    if (!admin || !verifyPassword(String(password), admin.passwordHash)) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }
    const token = signToken({ sub: admin.id, email: admin.email, role: admin.role, name: admin.name });
    const refreshToken = generateRefreshToken();
    await db.refreshToken.create({
      data: {
        userId: admin.id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });
    return res.status(200).json({
      success: true,
      token,
      refreshToken,
      admin: { id: admin.id, name: admin.name, email: admin.email, role: admin.role },
    });
  } catch (error) {
    console.error('Admin login error:', error.message);
    return res.status(500).json({ success: false, message: 'Login failed.' });
  }
};

// GET /api/v1/training/admin/sessions
const listAllSessions = async (_req, res) => {
  const db = getPrisma();
  const sessions = await db.session.findMany({ orderBy: { startAt: 'desc' } });
  return res.status(200).json({ success: true, sessions });
};

// POST /api/v1/training/admin/sessions
const createSession = async (req, res) => {
  try {
    const {
      slug, title, track, description, outcomes, agenda, mode, venue,
      trainerName, startAt, endAt, pricePaise, capacity, status, meetingLink,
    } = req.body || {};
    const db = getPrisma();
    const session = await db.session.create({
      data: {
        slug, title, track, description, outcomes, agenda, mode, venue, trainerName,
        startAt: new Date(startAt),
        endAt: new Date(endAt),
        pricePaise: Number(pricePaise),
        capacity: Number(capacity),
        status: status || 'DRAFT',
        meetingLink,
      },
    });
    return res.status(201).json({ success: true, session });
  } catch (error) {
    console.error('Create session error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to create session.' });
  }
};

// PATCH /api/v1/training/admin/sessions/:id
const updateSession = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.startAt) data.startAt = new Date(data.startAt);
    if (data.endAt) data.endAt = new Date(data.endAt);
    if (data.pricePaise != null) data.pricePaise = Number(data.pricePaise);
    if (data.capacity != null) data.capacity = Number(data.capacity);
    const db = getPrisma();
    const session = await db.session.update({ where: { id: req.params.id }, data });
    return res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('Update session error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to update session.' });
  }
};

// GET /api/v1/training/admin/registrations
const listRegistrations = async (_req, res) => {
  const db = getPrisma();
  const registrations = await db.registration.findMany({
    orderBy: { createdAt: 'desc' },
    include: { session: { select: { title: true, slug: true } }, voucher: true },
  });
  return res.status(200).json({ success: true, registrations });
};

// PATCH /api/v1/training/admin/registrations/:id/attendance
const markAttendance = async (req, res) => {
  const { attendance } = req.body || {};
  if (!['UNMARKED', 'PRESENT', 'ABSENT'].includes(attendance)) {
    return res.status(400).json({ success: false, message: 'Invalid attendance status.' });
  }
  const db = getPrisma();
  const reg = await db.registration.update({
    where: { id: req.params.id },
    data: { attendance },
  });
  return res.status(200).json({ success: true, registration: reg });
};

// GET /api/v1/training/admin/leads
const listLeads = async (_req, res) => {
  const db = getPrisma();
  const leads = await db.lead.findMany({ orderBy: { createdAt: 'desc' } });
  return res.status(200).json({ success: true, leads });
};

// GET /api/v1/training/admin/export/:type
const exportCsv = async (req, res) => {
  const type = req.params.type;
  const db = getPrisma();
  if (type === 'registrations') {
    const rows = await db.registration.findMany({
      orderBy: { createdAt: 'desc' },
      include: { session: { select: { title: true } } },
    });
    const header = ['bookingRef', 'session', 'name', 'email', 'mobile', 'city', 'organisation', 'paymentStatus', 'attendance', 'createdAt'];
    const lines = [header.join(',')];
    for (const r of rows) {
      lines.push([r.bookingRef, r.session?.title, r.name, r.email, r.mobile, r.city, r.organisation, r.paymentStatus, r.attendance, r.createdAt.toISOString()].map(csvEscape).join(','));
    }
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="registrations.csv"');
    return res.send(lines.join('\n'));
  }
  if (type === 'leads') {
    const rows = await db.lead.findMany({ orderBy: { createdAt: 'desc' } });
    const header = ['id', 'type', 'organisation', 'name', 'email', 'mobile', 'interest', 'source', 'status', 'createdAt'];
    const lines = [header.join(',')];
    for (const l of rows) {
      lines.push([l.id, l.type, l.organisation, l.name, l.email, l.mobile, l.interest, l.source, l.status, l.createdAt.toISOString()].map(csvEscape).join(','));
    }
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');
    return res.send(lines.join('\n'));
  }
  return res.status(400).json({ success: false, message: 'Unknown export type.' });
};

// GET /api/v1/training/admin/staff
const listStaff = async (_req, res) => {
  const db = getPrisma();
  const staff = await db.adminUser.findMany({
    where: { role: { in: ['STAFF', 'ADMIN'] } },
    select: { id: true, name: true, email: true, role: true },
    orderBy: { name: 'asc' },
  });
  return res.status(200).json({ success: true, staff });
};

// PATCH /api/v1/training/admin/sessions/:id/assign
const assignStaff = async (req, res) => {
  try {
    const { staffId } = req.body || {};
    if (!staffId || typeof staffId !== 'string') {
      return res.status(400).json({ success: false, message: 'staffId is required.' });
    }
    const db = getPrisma();
    const staff = await db.adminUser.findUnique({ where: { id: staffId } });
    if (!staff || !['STAFF', 'ADMIN'].includes(staff.role)) {
      return res.status(404).json({ success: false, message: 'Staff user not found.' });
    }
    const session = await db.session.update({
      where: { id: req.params.id },
      data: { assignedStaffId: staffId, status: 'STAFF_ASSIGNED' },
      include: { assignedStaff: { select: { id: true, name: true, email: true } } },
    });
    return res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('Assign staff error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to assign staff.' });
  }
};

// GET /api/v1/training/staff/sessions
const listAssignedSessions = async (req, res) => {
  const db = getPrisma();
  const where = req.admin.role === 'ADMIN' ? {} : { assignedStaffId: req.admin.sub };
  const sessions = await db.session.findMany({
    where,
    orderBy: { startAt: 'asc' },
    include: { assignedStaff: { select: { id: true, name: true, email: true } } },
  });
  return res.status(200).json({ success: true, sessions });
};

// POST /api/v1/training/staff/sessions/:id/complete
const submitCompletion = async (req, res) => {
  try {
    const { completionImages, completionNotes } = req.body || {};
    const images = Array.isArray(completionImages)
      ? completionImages.filter((u) => typeof u === 'string' && u.trim().length > 0)
      : [];

    if (images.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one completion image is required to complete the event.',
      });
    }

    const db = getPrisma();
    const existing = await db.session.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    if (req.admin.role !== 'ADMIN' && existing.assignedStaffId !== req.admin.sub) {
      return res.status(403).json({ success: false, message: 'Not assigned to this session.' });
    }

    const session = await db.session.update({
      where: { id: req.params.id },
      data: {
        completionImages: images,
        completionNotes: typeof completionNotes === 'string' ? completionNotes.trim() || null : null,
        completedAt: new Date(),
        status: 'COMPLETION_UPLOADED',
      },
    });
    return res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('Submit completion error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to submit completion proof.' });
  }
};

// PATCH /api/v1/training/admin/sessions/:id/approve-completion
const approveCompletion = async (req, res) => {
  try {
    const db = getPrisma();
    const session = await db.session.update({
      where: { id: req.params.id },
      data: { status: 'COMPLETED' },
    });
    return res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('Approve completion error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to approve completion.' });
  }
};

function hasSequence(str) {
  const lower = String(str || '').toLowerCase();
  for (let i = 0; i <= lower.length - 3; i += 1) {
    const a = lower.charCodeAt(i);
    const b = lower.charCodeAt(i + 1);
    const c = lower.charCodeAt(i + 2);
    const isAlnum = (x) => (x >= 48 && x <= 57) || (x >= 97 && x <= 122);
    if (isAlnum(a) && isAlnum(b) && isAlnum(c)) {
      if ((b === a + 1 && c === b + 1) || (b === a - 1 && c === b - 1)) {
        return true;
      }
    }
  }
  return false;
}

function validateStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter (a-z).';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter (A-Z).';
  }
  if (!/[0-9]/.test(password)) {
    return 'Password must contain at least one number (0-9).';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must contain at least one special character (e.g. @, #, $, !).';
  }
  if (hasSequence(password)) {
    return 'Password cannot contain sequences like 123, 321, abc, or cba.';
  }
  return null;
}

// POST /api/v1/training/auth/signup (client account creation)
const clientSignup = async (req, res) => {
  try {
    const { name, email, mobile, organisation, city, password, confirmPassword, consent } = req.body || {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedMobile = typeof mobile === 'string' ? mobile.replace(/[\s\-()]/g, '') : '';
    if (trimmedName.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your full name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!/^\+[1-9]\d{6,14}$/.test(normalizedMobile)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid phone number with country code.' });
    }
    const pwdError = validateStrongPassword(password);
    if (pwdError) {
      return res.status(400).json({ success: false, message: pwdError });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    if (consent !== true) {
      return res.status(400).json({ success: false, message: 'Please accept the consent checkbox.' });
    }
    const db = getPrisma();
    const existing = await db.adminUser.findUnique({ where: { email: trimmedEmail } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    const { hashPassword } = require('../middleware/auth');
    const user = await db.adminUser.create({
      data: {
        name: trimmedName,
        email: trimmedEmail,
        mobile: normalizedMobile,
        organisation: typeof organisation === 'string' ? organisation.trim() || null : null,
        city: typeof city === 'string' ? city.trim() || null : null,
        consent: true,
        consentAt: new Date(),
        role: 'USER',
        passwordHash: hashPassword(password),
      },
      select: { id: true, name: true, email: true, mobile: true, organisation: true, city: true, role: true },
    });
    const token = signToken({ sub: user.id, email: user.email, role: user.role, name: user.name });
    return res.status(201).json({ success: true, token, user });
  } catch (error) {
    console.error('Client signup error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to create account.' });
  }
};

// POST /api/v1/training/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    const db = getPrisma();
    const user = await db.adminUser.findUnique({ where: { email } });
    // Always respond with generic success to prevent email enumeration
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an account exists for this email, a 6-digit reset code has been sent.',
      });
    }
    const crypto = require('crypto');
    const { hashPassword } = require('../middleware/auth');
    const { sendEmail } = require('../utils/sendEmail');
    const code = String(crypto.randomInt(100000, 999999));
    await db.emailOtp.create({
      data: {
        email,
        codeHash: hashPassword(code),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });
    const mailRes = await sendEmail({
      to: email,
      subject: 'Reset your Eazzio Training password',
      html: `<p>Your 6-digit password reset code is: <strong>${code}</strong></p><p>It expires in 15 minutes.</p>`,
    });
    if (!mailRes.sent) {
      console.log(`[DEV ONLY - SMTP not set] Reset code for ${email}: ${code}`);
    }
    return res.status(200).json({
      success: true,
      message: 'If an account exists for this email, a 6-digit reset code has been sent.',
    });
  } catch (error) {
    console.error('Forgot password error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to process request.' });
  }
};

// POST /api/v1/training/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { email, otp, password, confirmPassword } = req.body || {};
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedOtp = typeof otp === 'string' ? otp.trim() : '';
    if (!trimmedEmail || !/^\d{6}$/.test(trimmedOtp)) {
      return res.status(400).json({ success: false, message: 'Valid email and 6-digit code are required.' });
    }
    const pwdError = validateStrongPassword(password);
    if (pwdError) {
      return res.status(400).json({ success: false, message: pwdError });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    const db = getPrisma();
    const record = await db.emailOtp.findFirst({
      where: {
        email: trimmedEmail,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    const { hashPassword } = require('../middleware/auth');
    if (!record || !verifyPassword(trimmedOtp, record.codeHash)) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset code.' });
    }
    await db.$transaction([
      db.adminUser.update({
        where: { email: trimmedEmail },
        data: { passwordHash: hashPassword(password) },
      }),
      db.emailOtp.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);
    return res.status(200).json({ success: true, message: 'Password reset successfully. You can now sign in.' });
  } catch (error) {
    console.error('Reset password error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to reset password.' });
  }
};

// GET /api/v1/training/me/bookings (USER sees only their own bookings)
const listMyBookings = async (req, res) => {
  try {
    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const registrations = await db.registration.findMany({
      where: { email: userEmail },
      orderBy: { createdAt: 'desc' },
      include: {
        session: {
          select: {
            id: true,
            slug: true,
            title: true,
            track: true,
            mode: true,
            venue: true,
            startAt: true,
            endAt: true,
            status: true,
          },
        },
        voucher: true,
      },
    });
    return res.status(200).json({ success: true, bookings: registrations });
  } catch (error) {
    console.error('List my bookings error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load your bookings.' });
  }
};

// GET /api/v1/training/services (public editable catalog)
const listServices = async (_req, res) => {
  const db = getPrisma();
  const services = await db.service.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
  });
  return res.status(200).json({ success: true, services });
};

// POST /api/v1/training/admin/services
const createService = async (req, res) => {
  try {
    const db = getPrisma();
    const b = req.body || {};
    const slug = (b.slug || b.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const service = await db.service.create({
      data: {
        slug,
        section: b.section || 'businesses',
        sectionTitle: b.sectionTitle || 'FOR BUSINESSES',
        name: b.name,
        summary: b.summary || b.name,
        covers: b.covers || null,
        forWhom: b.forWhom || null,
        duration: b.duration || null,
        price: b.price || 'Quoted on request',
        extra: b.extra || null,
        action: b.action === 'book' ? 'book' : 'request',
        isCustom: Boolean(b.isCustom),
        isActive: b.isActive !== false,
        sortOrder: Number(b.sortOrder || 0),
      },
    });
    return res.status(201).json({ success: true, service });
  } catch (error) {
    console.error('Create service error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to create service.' });
  }
};

// PATCH /api/v1/training/admin/services/:id
const updateService = async (req, res) => {
  try {
    const db = getPrisma();
    const service = await db.service.update({
      where: { id: req.params.id },
      data: req.body || {},
    });
    return res.status(200).json({ success: true, service });
  } catch (error) {
    console.error('Update service error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to update service.' });
  }
};

// DELETE /api/v1/training/admin/services/:id
const deleteService = async (req, res) => {
  try {
    const db = getPrisma();
    await db.service.delete({ where: { id: req.params.id } });
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Delete service error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to delete service.' });
  }
};

// PATCH /api/v1/training/me/profile (updates signed-in user's own profile fields)
const updateMyProfile = async (req, res) => {
  try {
    const db = getPrisma();
    const { name, mobile, organisation, city } = req.body || {};
    const data = {};
    if (typeof name === 'string' && name.trim().length >= 2) data.name = name.trim();
    if (typeof mobile === 'string') data.mobile = mobile.trim() || null;
    if (typeof organisation === 'string') data.organisation = organisation.trim() || null;
    if (typeof city === 'string') data.city = city.trim() || null;
    if (Object.keys(data).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid profile fields provided.' });
    }
    const user = await db.adminUser.update({
      where: { id: req.admin.sub },
      data,
      select: { id: true, name: true, email: true, role: true, mobile: true, organisation: true, city: true },
    });
    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error('Update profile error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update profile.' });
  }
};

// DELETE /api/v1/training/me/account (USER deletes their own account)
const deleteMyAccount = async (req, res) => {
  try {
    const db = getPrisma();
    await db.adminUser.delete({ where: { id: req.admin.sub } });
    return res.status(200).json({ success: true, message: 'Account deleted.' });
  } catch (error) {
    console.error('Delete account error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete account.' });
  }
};

// POST /api/v1/training/company/signup (Multi-tenant SaaS company onboarding: $39.99/mo, 14-day trial)
const companySignup = async (req, res) => {
  try {
    const { companyName, name, email, mobile, password, confirmPassword } = req.body || {};
    const trimmedCompany = typeof companyName === 'string' ? companyName.trim() : '';
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (trimmedCompany.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter your company name.' });
    }
    if (trimmedName.length < 2) {
      return res.status(400).json({ success: false, message: 'Please enter the admin full name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    const pwdError = validateStrongPassword(password);
    if (pwdError) return res.status(400).json({ success: false, message: pwdError });
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const db = getPrisma();
    const existing = await db.adminUser.findUnique({ where: { email: trimmedEmail } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const crypto = require('crypto');
    const { hashPassword } = require('../middleware/auth');
    const slugBase = trimmedCompany.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'company';
    const slug = `${slugBase}-${crypto.randomBytes(2).toString('hex')}`;
    const trialEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

    const { company, user } = await db.$transaction(async (tx) => {
      const createdCompany = await tx.company.create({
        data: {
          name: trimmedCompany,
          slug,
          plan: 'STARTER_MONTHLY',
          priceCents: 3999,
          currency: 'USD',
          subscriptionStatus: 'TRIAL',
          currentPeriodEnd: trialEnd,
        },
      });
      const createdUser = await tx.adminUser.create({
        data: {
          companyId: createdCompany.id,
          name: trimmedName,
          email: trimmedEmail,
          mobile: typeof mobile === 'string' ? mobile.replace(/[\s\-()]/g, '') || null : null,
          role: 'ADMIN',
          consent: true,
          consentAt: new Date(),
          passwordHash: hashPassword(password),
        },
        select: { id: true, name: true, email: true, role: true, companyId: true },
      });
      return { company: createdCompany, user: createdUser };
    });

    const token = signToken({
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      companyId: company.id,
    });
    return res.status(201).json({
      success: true,
      token,
      user,
      company: {
        id: company.id,
        name: company.name,
        slug: company.slug,
        plan: company.plan,
        priceCents: company.priceCents,
        currency: company.currency,
        subscriptionStatus: company.subscriptionStatus,
        currentPeriodEnd: company.currentPeriodEnd,
      },
    });
  } catch (error) {
    console.error('Company signup error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to register company.' });
  }
};

// PATCH /api/v1/training/admin/leads/:id/workflow (8-stage manual booking flow)
const WORKFLOW_ORDER = [
  'REQUESTED',
  'QUOTED',
  'ACCEPTED',
  'ADVANCE_PAID',
  'TRAINER_ASSIGNED',
  'DELIVERED',
  'BALANCE_PAID',
  'COMPLETED',
];

const updateLeadWorkflow = async (req, res) => {
  try {
    const {
      workflowStatus,
      quotedHeadcount,
      quoteAmountPaise,
      advancePaidPaise,
      balancePaidPaise,
      assignedStaffId,
      completionImage,
      workflowNotes,
    } = req.body || {};

    const db = getPrisma();
    const current = await db.lead.findUnique({ where: { id: req.params.id } });
    if (!current) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }

    if (workflowStatus && workflowStatus !== current.workflowStatus) {
      if (workflowStatus !== 'CANCELLED') {
        const curIdx = WORKFLOW_ORDER.indexOf(current.workflowStatus);
        const nextIdx = WORKFLOW_ORDER.indexOf(workflowStatus);
        if (nextIdx === -1) {
          return res.status(400).json({ success: false, message: 'Invalid workflowStatus.' });
        }
        if (nextIdx !== curIdx + 1) {
          return res.status(400).json({
            success: false,
            message: `Cannot skip stage: ${current.workflowStatus} must move to ${WORKFLOW_ORDER[curIdx + 1] || 'COMPLETED'} (or CANCELLED).`,
          });
        }
      }

      const effQuote = quoteAmountPaise != null ? Number(quoteAmountPaise) : current.quoteAmountPaise;
      const effAdv = advancePaidPaise != null ? Number(advancePaidPaise) : current.advancePaidPaise;
      const effBal = balancePaidPaise != null ? Number(balancePaidPaise) : current.balancePaidPaise;
      const effStaff = assignedStaffId !== undefined ? assignedStaffId : current.assignedStaffId;
      const effImg = completionImage !== undefined ? completionImage : current.completionImage;

      if (workflowStatus === 'QUOTED' && (!effQuote || effQuote <= 0)) {
        return res.status(400).json({ success: false, message: 'QUOTED requires a quote amount.' });
      }
      if (workflowStatus === 'ADVANCE_PAID' && (!effAdv || effAdv <= 0)) {
        return res.status(400).json({ success: false, message: 'ADVANCE_PAID requires an advance amount.' });
      }
      if (workflowStatus === 'TRAINER_ASSIGNED' && !effStaff) {
        return res.status(400).json({ success: false, message: 'TRAINER_ASSIGNED requires an assigned trainer.' });
      }
      if (workflowStatus === 'DELIVERED' && !effImg) {
        return res.status(400).json({ success: false, message: 'DELIVERED requires a completion image.' });
      }
      if (workflowStatus === 'BALANCE_PAID' && (!effBal || effBal <= 0)) {
        return res.status(400).json({ success: false, message: 'BALANCE_PAID requires a balance amount.' });
      }
    }

    const MAX_PAISE = 2000000000; // PostgreSQL 32-bit INT safe cap (₹2 crore)
    for (const [k, v] of [['quoteAmountPaise', quoteAmountPaise], ['advancePaidPaise', advancePaidPaise], ['balancePaidPaise', balancePaidPaise]]) {
      if (v != null && (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > MAX_PAISE)) {
        return res.status(400).json({ success: false, message: `${k} must be between 0 and ₹2,00,00,000.` });
      }
    }

    // Overpayment guards
    const finalQuote = quoteAmountPaise != null ? Number(quoteAmountPaise) : current.quoteAmountPaise;
    const finalAdv = advancePaidPaise != null ? Number(advancePaidPaise) : (current.advancePaidPaise || 0);
    const finalBal = balancePaidPaise != null ? Number(balancePaidPaise) : (current.balancePaidPaise || 0);
    if (finalQuote && finalQuote > 0) {
      if (finalAdv > finalQuote) {
        return res.status(400).json({ success: false, message: 'Advance paid cannot exceed the quote amount.' });
      }
      if (finalAdv + finalBal > finalQuote) {
        return res.status(400).json({ success: false, message: 'Advance + balance paid cannot exceed the quote amount.' });
      }
    }

    const data = {};
    if (workflowStatus) data.workflowStatus = workflowStatus;
    if (quotedHeadcount != null && quotedHeadcount !== '') {
      const hc = Number(quotedHeadcount);
      if (!Number.isInteger(hc) || hc <= 0) {
        return res.status(400).json({ success: false, message: 'quotedHeadcount must be a positive integer.' });
      }
      const existingParticipants = await db.participant.count({ where: { leadId: req.params.id } });
      if (hc < existingParticipants) {
        return res.status(400).json({
          success: false,
          message: `Cannot lower headcount below the ${existingParticipants} participant(s) already added.`,
        });
      }
      data.quotedHeadcount = hc;
    }
    if (quoteAmountPaise != null) data.quoteAmountPaise = Number(quoteAmountPaise);
    if (advancePaidPaise != null) data.advancePaidPaise = Number(advancePaidPaise);
    if (balancePaidPaise != null) data.balancePaidPaise = Number(balancePaidPaise);
    if (assignedStaffId !== undefined) data.assignedStaffId = assignedStaffId || null;
    if (completionImage !== undefined) data.completionImage = completionImage || null;
    if (workflowNotes !== undefined) data.workflowNotes = workflowNotes || null;

    // Auto-move REQUESTED -> QUOTED as soon as Admin saves a quote amount
    if (
      current.workflowStatus === 'REQUESTED' &&
      (!workflowStatus || workflowStatus === 'REQUESTED') &&
      Number(quoteAmountPaise) > 0
    ) {
      data.workflowStatus = 'QUOTED';
    }

    const lead = await db.lead.update({ where: { id: req.params.id }, data });
    return res.status(200).json({ success: true, lead });
  } catch (error) {
    console.error('Update lead workflow error:', error.message);
    return res.status(400).json({ success: false, message: 'Unable to update workflow.' });
  }
};

// POST /api/v1/training/admin/staff (admin adds staff; returns password setup token/link)
const addStaff = async (req, res) => {
  try {
    const { name, email, mobile, password, staffType } = req.body || {};
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!name || !trimmedEmail) {
      return res.status(400).json({ success: false, message: 'Name and email are required.' });
    }
    if (password && String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }
    const db = getPrisma();
    const existing = await db.adminUser.findUnique({ where: { email: trimmedEmail } });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email already exists.' });
    }
    const crypto = require('crypto');
    const { hashPassword } = require('../middleware/auth');
    const chosenPassword = password && String(password).length >= 8 ? String(password) : crypto.randomBytes(16).toString('hex');
    const safeType = staffType === 'COORDINATOR' ? 'Coordinator' : 'Trainer';
    const staff = await db.adminUser.create({
      data: {
        name: name.trim(),
        email: trimmedEmail,
        mobile: mobile || null,
        organisation: safeType,
        role: 'STAFF',
        isActive: true,
        passwordHash: hashPassword(chosenPassword),
      },
      select: { id: true, name: true, email: true, mobile: true, organisation: true, role: true, isActive: true },
    });
    const code = String(crypto.randomInt(100000, 999999));
    await db.emailOtp.create({
      data: { email: trimmedEmail, codeHash: hashPassword(code), expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
    });
    const appOrigin = (process.env.ALLOWED_ORIGIN || 'http://localhost:5173').split(',')[0].trim();
    const setupLink = `${appOrigin}/client/forgot-password?email=${encodeURIComponent(trimmedEmail)}&code=${code}`;
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV ONLY] Staff password setup link for ${trimmedEmail}: ${setupLink}`);
    }
    return res.status(201).json({ success: true, staff, setupLink });
  } catch (error) {
    console.error('Add staff error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to add staff.' });
  }
};

// PATCH /api/v1/training/admin/staff/:id
const updateStaff = async (req, res) => {
  try {
    const { name, mobile, staffType, role, password } = req.body || {};
    const data = {};
    if (name && String(name).trim()) data.name = String(name).trim();
    if (mobile !== undefined) data.mobile = mobile ? String(mobile).trim() : null;
    if (staffType) data.organisation = staffType === 'COORDINATOR' ? 'Coordinator' : 'Trainer';
    if (role && ['STAFF', 'ADMIN'].includes(role)) data.role = role;
    if (password && String(password).trim()) {
      if (String(password).length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
      }
      const { hashPassword } = require('../middleware/auth');
      data.passwordHash = hashPassword(String(password));
    }
    const db = getPrisma();
    const staff = await db.adminUser.update({
      where: { id: req.params.id },
      data,
      select: { id: true, name: true, email: true, mobile: true, organisation: true, role: true, isActive: true },
    });
    return res.status(200).json({ success: true, staff });
  } catch (error) {
    console.error('Update staff error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update staff.' });
  }
};

// PATCH /api/v1/training/admin/users/:id/active (disable/enable staff or client)
const toggleUserActive = async (req, res) => {
  try {
    const { isActive } = req.body || {};
    const db = getPrisma();
    const user = await db.adminUser.update({
      where: { id: req.params.id },
      data: { isActive: Boolean(isActive) },
      select: { id: true, name: true, email: true, role: true, isActive: true },
    });
    return res.status(200).json({ success: true, user });
  } catch (error) {
    return res.status(400).json({ success: false, message: 'Unable to update user status.' });
  }
};

// GET /api/v1/training/admin/clients
const listClients = async (_req, res) => {
  const db = getPrisma();
  const clients = await db.adminUser.findMany({
    where: { role: 'USER' },
    select: { id: true, name: true, email: true, mobile: true, organisation: true, city: true, isActive: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  });
  return res.status(200).json({ success: true, clients });
};

// GET /api/v1/training/staff/requests (assigned lead requests only)
const listAssignedRequests = async (req, res) => {
  const db = getPrisma();
  const where = req.admin.role === 'ADMIN' ? {} : { assignedStaffId: req.admin.sub };
  const requests = await db.lead.findMany({ where, orderBy: { createdAt: 'desc' } });
  return res.status(200).json({ success: true, requests });
};

// POST /api/v1/training/staff/requests/:id/complete (staff uploads completion photo)
const completeAssignedRequest = async (req, res) => {
  try {
    const { completionImage, workflowNotes } = req.body || {};
    if (!completionImage || typeof completionImage !== 'string') {
      return res.status(400).json({ success: false, message: 'completionImage is required.' });
    }
    const db = getPrisma();
    const existing = await db.lead.findUnique({ where: { id: req.params.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Request not found.' });
    if (req.admin.role !== 'ADMIN' && existing.assignedStaffId !== req.admin.sub) {
      return res.status(403).json({ success: false, message: 'Not assigned to this request.' });
    }
    const lead = await db.lead.update({
      where: { id: req.params.id },
      data: { completionImage: completionImage.trim(), workflowNotes: workflowNotes || existing.workflowNotes, workflowStatus: 'DELIVERED' },
    });
    return res.status(200).json({ success: true, lead });
  } catch (error) {
    return res.status(400).json({ success: false, message: 'Unable to complete request.' });
  }
};

// GET /api/v1/training/me/appointments (USER sees only their own appointment requests)
const listMyAppointments = async (req, res) => {
  try {
    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const appointments = await db.lead.findMany({
      where: { email: userEmail },
      orderBy: { createdAt: 'desc' },
    });
    return res.status(200).json({ success: true, appointments });
  } catch (error) {
    console.error('List my appointments error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load appointments.' });
  }
};

// POST /api/v1/training/me/appointments/:id/accept (Client accepts a QUOTED appointment)
const acceptMyAppointment = async (req, res) => {
  try {
    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const lead = await db.lead.findUnique({ where: { id: req.params.id } });
    if (!lead || String(lead.email || '').trim().toLowerCase() !== userEmail) {
      return res.status(404).json({ success: false, message: 'Appointment not found.' });
    }
    if (lead.workflowStatus !== 'QUOTED') {
      return res.status(400).json({ success: false, message: 'Only QUOTED appointments can be accepted.' });
    }
    const updated = await db.lead.update({
      where: { id: lead.id },
      data: { workflowStatus: 'ACCEPTED' },
    });
    return res.status(200).json({ success: true, appointment: updated });
  } catch (error) {
    console.error('Accept appointment error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to accept quote.' });
  }
};

// POST /api/v1/training/auth/refresh (rotates refresh token & issues new 15m access token)
const refreshSession = async (req, res) => {
  try {
    const raw = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : '';
    if (!raw) {
      return res.status(401).json({ success: false, message: 'Refresh token is required.' });
    }
    const db = getPrisma();
    const tokenHash = hashRefreshToken(raw);
    const existing = await db.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!existing || existing.expiresAt < new Date()) {
      return res.status(401).json({ success: false, message: 'Refresh token expired or invalid.' });
    }
    if (existing.revokedAt) {
      // Reuse of a revoked refresh token: revoke all active tokens for this user
      await db.refreshToken.updateMany({
        where: { userId: existing.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      console.warn(JSON.stringify({
        ts: new Date().toISOString(),
        level: 'warn',
        event: 'refresh_token_reuse_detected',
        userId: existing.userId,
      }));
      return res.status(401).json({
        success: false,
        message: 'Refresh token reuse detected. Please log in again.',
      });
    }
    if (!existing.user || existing.user.isActive === false) {
      return res.status(403).json({ success: false, message: 'Account is disabled.' });
    }

    const nextRefresh = generateRefreshToken();
    const rotated = await db.$transaction(async (tx) => {
      const claim = await tx.refreshToken.updateMany({
        where: { id: existing.id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      if (claim.count === 0) {
        await tx.refreshToken.updateMany({
          where: { userId: existing.userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        return false;
      }
      await tx.refreshToken.create({
        data: {
          userId: existing.userId,
          tokenHash: hashRefreshToken(nextRefresh),
          expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
        },
      });
      return true;
    });

    if (!rotated) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token reuse detected. Please log in again.',
      });
    }

    const u = existing.user;
    const token = signToken({ sub: u.id, email: u.email, role: u.role, name: u.name });
    return res.status(200).json({
      success: true,
      token,
      refreshToken: nextRefresh,
      user: { id: u.id, name: u.name, email: u.email, role: u.role },
    });
  } catch (error) {
    console.error('Refresh session error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to refresh session.' });
  }
};

// POST /api/v1/training/auth/logout (revokes refresh token)
const logoutSession = async (req, res) => {
  try {
    const raw = typeof req.body?.refreshToken === 'string' ? req.body.refreshToken.trim() : '';
    if (raw) {
      const db = getPrisma();
      await db.refreshToken.updateMany({
        where: { tokenHash: hashRefreshToken(raw), revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return res.status(200).json({ success: true, message: 'Logged out.' });
  } catch (error) {
    console.error('Logout session error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to log out.' });
  }
};

module.exports = {
  login,
  refreshSession,
  logoutSession,
  clientSignup,
  companySignup,
  updateLeadWorkflow,
  addStaff,
  updateStaff,
  toggleUserActive,
  listClients,
  listAssignedRequests,
  completeAssignedRequest,
  listMyAppointments,
  acceptMyAppointment,
  forgotPassword,
  resetPassword,
  listMyBookings,
  updateMyProfile,
  deleteMyAccount,
  listServices,
  createService,
  updateService,
  deleteService,
  listAllSessions,
  createSession,
  updateSession,
  listRegistrations,
  markAttendance,
  listLeads,
  exportCsv,
  listStaff,
  assignStaff,
  listAssignedSessions,
  submitCompletion,
  approveCompletion,
};
