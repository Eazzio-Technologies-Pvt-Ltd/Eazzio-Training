const { PrismaClient } = require('@prisma/client');

let prisma;
function getPrisma() {
  if (!prisma) {
    prisma = new PrismaClient();
  }
  return prisma;
}

const VALID_INTERESTS = new Set([
  'webinar',
  'seminar',
  'corporate',
  'college',
  'tctc',
  'books',
  'payroll',
  'custom',
  'transforce',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_REGEX = /^\+[1-9]\d{6,14}$/;

const submitInterest = async (req, res) => {
  try {
    const { name, email, mobile, interest, consent } = req.body || {};

    const errors = {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedMobile =
      typeof mobile === 'string' ? mobile.replace(/[\s\-()]/g, '') : '';
    const trimmedInterest = typeof interest === 'string' ? interest.trim().toLowerCase() : '';

    if (trimmedName.length < 2 || trimmedName.length > 120) {
      errors.name = 'Please enter your full name (2–120 characters).';
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!E164_REGEX.test(normalizedMobile)) {
      errors.mobile =
        'Please enter a valid international phone number with country code (e.g. +919876543210).';
    }
    if (!VALID_INTERESTS.has(trimmedInterest)) {
      errors.interest = 'Please select a valid track or interest.';
    }
    if (consent !== true) {
      errors.consent = 'Please accept the consent checkbox to proceed.';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors,
      });
    }

    if (!process.env.DATABASE_URL) {
      return res.status(503).json({
        success: false,
        message: 'Database is not configured yet. Please add DATABASE_URL to backend/.env.',
      });
    }

    const db = getPrisma();
    const lead = await db.lead.create({
      data: {
        type: 'INTEREST',
        name: trimmedName,
        email: trimmedEmail,
        mobile: normalizedMobile,
        interest: trimmedInterest,
        source: 'training-web-phase-1',
        consent: true,
        consentAt: new Date(),
        status: 'NEW',
      },
      select: {
        id: true,
        name: true,
        interest: true,
        createdAt: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you! We have registered your interest and will contact you soon.',
      lead,
    });
  } catch (error) {
    console.error('Error submitting training interest:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to save your interest right now. Please try again shortly.',
    });
  }
};

const VALID_TRACKS = new Set(['WEBINAR', 'SEMINAR', 'CORPORATE']);

const listSessions = async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      return res.status(200).json({ success: true, sessions: [] });
    }
    const trackParam =
      typeof req.query.track === 'string' ? req.query.track.trim().toUpperCase() : '';
    const where = {
      status: 'PUBLISHED',
      startAt: { gte: new Date() },
      ...(VALID_TRACKS.has(trackParam) ? { track: trackParam } : {}),
    };
    const db = getPrisma();
    const sessions = await db.session.findMany({
      where,
      orderBy: { startAt: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
        track: true,
        description: true,
        mode: true,
        venue: true,
        trainerName: true,
        startAt: true,
        endAt: true,
        pricePaise: true,
        currency: true,
        capacity: true,
        seatsTaken: true,
        status: true,
        // meetingLink intentionally excluded from public response
      },
    });
    return res.status(200).json({ success: true, sessions });
  } catch (error) {
    console.error('Error listing sessions:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load sessions.' });
  }
};

const getSessionBySlug = async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    const db = getPrisma();
    const session = await db.session.findFirst({
      where: { slug: req.params.slug, status: 'PUBLISHED' },
      select: {
        id: true,
        slug: true,
        title: true,
        track: true,
        description: true,
        outcomes: true,
        agenda: true,
        mode: true,
        venue: true,
        trainerName: true,
        startAt: true,
        endAt: true,
        pricePaise: true,
        currency: true,
        capacity: true,
        seatsTaken: true,
        status: true,
        // meetingLink intentionally excluded from public response
      },
    });
    if (!session) {
      return res.status(404).json({ success: false, message: 'Session not found.' });
    }
    return res.status(200).json({ success: true, session });
  } catch (error) {
    console.error('Error fetching session:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load session.' });
  }
};

const submitEnquiry = async (req, res) => {
  try {
    const {
      type,
      organisation,
      name,
      email,
      mobile,
      teamSize,
      location,
      topic,
      preferredDate,
      consent,
    } = req.body || {};

    const errors = {};
    const leadType = type === 'COLLEGE' ? 'COLLEGE' : 'CORPORATE';
    const trimmedOrg = typeof organisation === 'string' ? organisation.trim() : '';
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedMobile =
      typeof mobile === 'string' ? mobile.replace(/[\s\-()]/g, '') : '';

    if (trimmedOrg.length < 2) errors.organisation = 'Please enter your organisation or college name.';
    if (trimmedName.length < 2) errors.name = 'Please enter a contact person name.';
    if (!EMAIL_REGEX.test(trimmedEmail)) errors.email = 'Please enter a valid email address.';
    if (!E164_REGEX.test(normalizedMobile)) {
      errors.mobile = 'Please enter a valid international phone number with country code.';
    }
    if (consent !== true) errors.consent = 'Please accept the consent checkbox.';

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ success: false, message: 'Validation failed.', errors });
    }
    if (!process.env.DATABASE_URL) {
      return res.status(503).json({
        success: false,
        message: 'Database is not configured yet. Please add DATABASE_URL to backend/.env.',
      });
    }

    const parsedDate = preferredDate ? new Date(preferredDate) : null;
    const db = getPrisma();
    const lead = await db.lead.create({
      data: {
        type: leadType,
        organisation: trimmedOrg,
        name: trimmedName,
        email: trimmedEmail,
        mobile: normalizedMobile,
        teamSize: typeof teamSize === 'string' ? teamSize.trim() || null : null,
        location: typeof location === 'string' ? location.trim() || null : null,
        topic: typeof topic === 'string' ? topic.trim() || null : null,
        preferredDate: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : null,
        interest: leadType === 'COLLEGE' ? 'college' : 'corporate',
        source: 'training-corporate-page',
        consent: true,
        consentAt: new Date(),
        status: 'NEW',
      },
      select: { id: true, type: true, organisation: true, createdAt: true },
    });

    return res.status(201).json({
      success: true,
      message: 'Enquiry received! Our team will contact you within 2 working days.',
      lead,
    });
  } catch (error) {
    console.error('Error submitting enquiry:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to submit enquiry right now.' });
  }
};

module.exports = {
  submitInterest,
  listSessions,
  getSessionBySlug,
  submitEnquiry,
};
