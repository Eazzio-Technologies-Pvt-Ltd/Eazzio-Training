const crypto = require('crypto');
const { PrismaClient } = require('@prisma/client');

let prisma;
function getPrisma() {
  if (!prisma) prisma = new PrismaClient();
  return prisma;
}

function makeCertCode() {
  const part = () => crypto.randomBytes(2).toString('hex').toUpperCase();
  return `EZ-CERT-${part()}-${part()}`;
}

// POST /api/v1/training/admin/leads/:id/certificates/issue (idempotent, PRESENT only on COMPLETED)
const issueCertificates = async (req, res) => {
  try {
    const db = getPrisma();
    const lead = await db.lead.findUnique({
      where: { id: req.params.id },
      include: { participants: { include: { certificate: true } } },
    });
    if (!lead) return res.status(404).json({ success: false, message: 'Appointment not found.' });
    if (lead.workflowStatus !== 'COMPLETED') {
      return res.status(400).json({ success: false, message: 'Certificates can only be issued after the appointment is COMPLETED.' });
    }

    const courseTitle = lead.topic || lead.interest || 'Eazzio Training Program';
    const eligible = lead.participants.filter((p) => p.attendance === 'PRESENT');
    const created = [];

    for (const p of eligible) {
      if (p.certificate) continue; // idempotent: skip already issued
      const cert = await db.certificate.create({
        data: {
          code: makeCertCode(),
          participantId: p.id,
          leadId: lead.id,
          recipientName: p.name,
          recipientEmail: p.email,
          courseTitle,
        },
      });
      created.push(cert);
    }

    return res.status(200).json({
      success: true,
      issuedCount: created.length,
      alreadyIssuedCount: eligible.length - created.length,
      eligibleCount: eligible.length,
      certificates: created,
    });
  } catch (error) {
    console.error('Issue certificates error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to issue certificates.' });
  }
};

// GET /api/v1/training/me/certificates (client sees certificates for their own appointments or email)
const listMyCertificates = async (req, res) => {
  try {
    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const myLeads = await db.lead.findMany({
      where: { email: userEmail },
      select: { id: true },
    });
    const leadIds = myLeads.map((l) => l.id);
    const certificates = await db.certificate.findMany({
      where: {
        OR: [
          { recipientEmail: userEmail },
          ...(leadIds.length > 0 ? [{ leadId: { in: leadIds } }] : []),
        ],
      },
      orderBy: { issuedAt: 'desc' },
    });
    return res.status(200).json({ success: true, certificates });
  } catch (error) {
    console.error('List certificates error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load certificates.' });
  }
};

// GET /api/v1/training/certificates/verify/:code (public verification, safe fields only)
const verifyCertificate = async (req, res) => {
  try {
    const db = getPrisma();
    const code = String(req.params.code || '').trim().toUpperCase();
    const cert = await db.certificate.findUnique({ where: { code } });
    if (!cert) return res.status(404).json({ success: false, valid: false, message: 'Certificate not found.' });
    return res.status(200).json({
      success: true,
      valid: true,
      certificate: {
        code: cert.code,
        recipientName: cert.recipientName,
        courseTitle: cert.courseTitle,
        issuedAt: cert.issuedAt,
      },
    });
  } catch (error) {
    console.error('Verify certificate error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to verify certificate.' });
  }
};

// GET /api/v1/training/me/vouchers (client sees ₹500 TCTC vouchers linked to their registrations)
const listMyVouchers = async (req, res) => {
  try {
    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const vouchers = await db.voucher.findMany({
      where: { registration: { email: userEmail } },
      orderBy: { createdAt: 'desc' },
      include: {
        registration: { select: { bookingRef: true, session: { select: { title: true } } } },
      },
    });
    return res.status(200).json({ success: true, vouchers });
  } catch (error) {
    console.error('List vouchers error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load vouchers.' });
  }
};

module.exports = {
  issueCertificates,
  listMyCertificates,
  listMyVouchers,
  verifyCertificate,
};
