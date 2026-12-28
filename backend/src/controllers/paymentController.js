const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');
const { sendEmail } = require('../utils/sendEmail');

let prisma;
function getPrisma() {
  if (!prisma) prisma = new PrismaClient();
  return prisma;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const E164_REGEX = /^\+[1-9]\d{6,14}$/;

function generateBookingRef() {
  return `EZT-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function generateVoucherCode() {
  return `TCTC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function safeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// POST /api/v1/training/registrations
const createRegistration = async (req, res) => {
  try {
    const { sessionId, name, mobile, email, city, organisation, consent } = req.body || {};

    const errors = {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const normalizedMobile = typeof mobile === 'string' ? mobile.replace(/[\s\-()]/g, '') : '';

    if (!sessionId || typeof sessionId !== 'string') errors.sessionId = 'Session is required.';
    if (trimmedName.length < 2) errors.name = 'Please enter your full name.';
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

    const db = getPrisma();
    const session = await db.session.findUnique({ where: { id: sessionId } });
    if (!session || session.status !== 'PUBLISHED') {
      return res.status(404).json({ success: false, message: 'Session not available.' });
    }
    if (new Date(session.startAt) <= new Date()) {
      return res.status(400).json({ success: false, message: 'Booking closed: session has started.' });
    }
    if (session.seatsTaken >= session.capacity) {
      return res.status(409).json({ success: false, message: 'Session is full.' });
    }

    // Server-side amount calculation (NEVER trust client)
    const amountPaise = session.pricePaise;
    const currency = session.currency || 'INR';

    // Create Razorpay order (test mode) via REST API if keys are set
    let razorpayOrderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
    if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
      const auth = Buffer.from(
        `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
      ).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency,
          receipt: generateBookingRef(),
          notes: { sessionId: session.id, slug: session.slug },
        }),
      });
      if (!rzpRes.ok) {
        return res.status(502).json({ success: false, message: 'Could not create payment order.' });
      }
      const order = await rzpRes.json();
      razorpayOrderId = order.id;
    }

    const bookingRef = generateBookingRef();
    const registration = await db.registration.create({
      data: {
        bookingRef,
        sessionId: session.id,
        name: trimmedName,
        mobile: normalizedMobile,
        email: trimmedEmail,
        city: typeof city === 'string' ? city.trim() || null : null,
        organisation: typeof organisation === 'string' ? organisation.trim() || null : null,
        paymentStatus: 'PENDING',
        consent: true,
        consentAt: new Date(),
        payments: {
          create: {
            razorpayOrderId,
            amountPaise,
            currency,
            status: 'PENDING',
          },
        },
      },
      include: { payments: true },
    });

    return res.status(201).json({
      success: true,
      registration: {
        id: registration.id,
        bookingRef: registration.bookingRef,
        amountPaise,
        currency,
        razorpayOrderId,
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
      },
    });
  } catch (error) {
    console.error('Error creating registration:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to create registration.' });
  }
};

// Shared atomic confirmation helper (used by both /verify and webhook)
async function confirmPaidRegistration({ razorpayOrderId, razorpayPaymentId, webhookEventId }) {
  const db = getPrisma();

  const result = await db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { razorpayOrderId },
      include: { registration: { include: { session: true, voucher: true } } },
    });

    if (!payment) return { status: 'NOT_FOUND' };
    if (payment.status === 'PAID') return { status: 'ALREADY_PAID', payment };
    if (webhookEventId && payment.webhookEventId === webhookEventId) {
      return { status: 'DUPLICATE_EVENT', payment };
    }

    const session = payment.registration.session;
    // Atomic seat increment guard to prevent overselling
    const updatedSession = await tx.session.updateMany({
      where: {
        id: session.id,
        seatsTaken: { lt: session.capacity },
      },
      data: { seatsTaken: { increment: 1 } },
    });

    if (updatedSession.count === 0) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', rawStatus: 'SESSION_FULL', razorpayPaymentId, webhookEventId },
      });
      await tx.registration.update({
        where: { id: payment.registrationId },
        data: { paymentStatus: 'FAILED' },
      });
      return { status: 'SESSION_FULL', payment };
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: { status: 'PAID', rawStatus: 'captured', razorpayPaymentId, webhookEventId },
    });

    const reg = await tx.registration.update({
      where: { id: payment.registrationId },
      data: { paymentStatus: 'PAID' },
      include: { session: true, voucher: true },
    });

    // Issue ₹500 TCTC voucher for WEBINAR attendees (single use, 30 days)
    let voucher = reg.voucher;
    if (session.track === 'WEBINAR' && !voucher) {
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      voucher = await tx.voucher.create({
        data: {
          code: generateVoucherCode(),
          registrationId: reg.id,
          valuePaise: 50000,
          currency: 'INR',
          expiresAt,
        },
      });
    }

    return { status: 'CONFIRMED', registration: reg, voucher };
  });

  if (result.status === 'CONFIRMED') {
    const { registration, voucher } = result;
    const meetingLine = registration.session.meetingLink
      ? `<p><strong>Joining Link:</strong> <a href="${registration.session.meetingLink}">${registration.session.meetingLink}</a></p>`
      : '<p>Joining details will be shared prior to the session.</p>';
    const voucherLine = voucher
      ? `<p><strong>₹500 TCTC Voucher Code:</strong> <code>${voucher.code}</code> (single use, valid for 30 days)</p>`
      : '';

    await sendEmail({
      to: registration.email,
      subject: `Booking Confirmed: ${registration.session.title} (${registration.bookingRef})`,
      html: `
        <h2>Your seat is confirmed!</h2>
        <p>Hi ${registration.name},</p>
        <p>Thank you for registering for <strong>${registration.session.title}</strong>.</p>
        <p><strong>Booking Reference:</strong> ${registration.bookingRef}</p>
        ${meetingLine}
        ${voucherLine}
        <p>Issued by Thesis Eduventures Pvt. Ltd.</p>
      `,
    });
  }

  return result;
}

// POST /api/v1/training/payments/verify
const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Missing payment verification fields.' });
    }
    if (!process.env.RAZORPAY_KEY_SECRET) {
      return res.status(503).json({ success: false, message: 'Payment gateway secret not configured.' });
    }

    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (!safeCompare(expected, razorpay_signature)) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' });
    }

    const result = await confirmPaidRegistration({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
    });

    if (result.status === 'SESSION_FULL') {
      return res.status(409).json({
        success: false,
        message: 'Session filled before payment confirmation. Please contact support for a refund.',
      });
    }
    if (result.status === 'NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    return res.status(200).json({
      success: true,
      status: result.status,
      bookingRef: result.registration?.bookingRef || result.payment?.registration?.bookingRef,
    });
  } catch (error) {
    console.error('Error verifying payment:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to verify payment.' });
  }
};

// POST /api/v1/training/webhooks/razorpay
const handleRazorpayWebhook = async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];
    const eventId = req.headers['x-razorpay-event-id'] || null;

    if (!secret || !signature) {
      return res.status(400).json({ success: false, message: 'Webhook signature missing.' });
    }

    const rawBody = JSON.stringify(req.body || {});
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    if (!safeCompare(expected, signature)) {
      return res.status(400).json({ success: false, message: 'Invalid webhook signature.' });
    }

    const event = req.body?.event;
    if (event === 'payment.captured' || event === 'order.paid') {
      const entity = req.body?.payload?.payment?.entity;
      if (entity?.order_id && entity?.id) {
        await confirmPaidRegistration({
          razorpayOrderId: entity.order_id,
          razorpayPaymentId: entity.id,
          webhookEventId: eventId,
        });
      }
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error.message);
    return res.status(500).json({ received: false });
  }
};

module.exports = {
  createRegistration,
  verifyPayment,
  handleRazorpayWebhook,
};
