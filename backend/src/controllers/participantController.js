const { PrismaClient } = require('@prisma/client');

let prisma;
function getPrisma() {
  if (!prisma) prisma = new PrismaClient();
  return prisma;
}

const EDITABLE_STAGES = ['ACCEPTED', 'ADVANCE_PAID', 'TRAINER_ASSIGNED', 'DELIVERED'];
const VISIBLE_STAGES = [...EDITABLE_STAGES, 'BALANCE_PAID', 'COMPLETED', 'CANCELLED'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function checkOwnership(lead, userEmail) {
  if (!lead) return { ok: false, status: 404, message: 'Appointment not found.' };
  const owner = String(lead.email || '').trim().toLowerCase();
  if (owner !== userEmail) {
    return { ok: false, status: 403, message: 'Forbidden: you can only manage participants on your own appointment.' };
  }
  return { ok: true };
}

// GET /api/v1/training/me/appointments/:id/participants
const listMyParticipants = async (req, res) => {
  try {
    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const lead = await db.lead.findUnique({
      where: { id: req.params.id },
      include: { participants: { orderBy: { createdAt: 'asc' } } },
    });
    const check = checkOwnership(lead, userEmail);
    if (!check.ok) return res.status(check.status).json({ success: false, message: check.message });
    if (!VISIBLE_STAGES.includes(lead.workflowStatus)) {
      return res.status(400).json({ success: false, message: 'Participants are available only after accepting the quote.' });
    }
    return res.status(200).json({
      success: true,
      limit: lead.quotedHeadcount,
      editable: EDITABLE_STAGES.includes(lead.workflowStatus),
      workflowStatus: lead.workflowStatus,
      participants: lead.participants,
    });
  } catch (error) {
    console.error('List participants error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load participants.' });
  }
};

// POST /api/v1/training/me/appointments/:id/participants
const addMyParticipant = async (req, res) => {
  try {
    const { name, email, mobile, consent } = req.body || {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedMobile = typeof mobile === 'string' ? mobile.trim() || null : null;

    if (!trimmedName || trimmedName.length < 2) {
      return res.status(400).json({ success: false, message: 'Participant name is required.' });
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      return res.status(400).json({ success: false, message: 'A valid participant email is required.' });
    }
    if (consent !== true) {
      return res.status(400).json({ success: false, message: 'Please confirm that participants agreed to share their details.' });
    }

    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();

    const result = await db.$transaction(async (tx) => {
      // Lock lead row inside transaction to prevent concurrent over-limit adds
      const [locked] = await tx.$queryRaw`SELECT id, email, "workflowStatus", "quotedHeadcount" FROM "Lead" WHERE id = ${req.params.id} FOR UPDATE`;
      const check = checkOwnership(locked, userEmail);
      if (!check.ok) return { error: check };

      if (!EDITABLE_STAGES.includes(locked.workflowStatus)) {
        return {
          error: {
            status: 400,
            message: `Cannot add participants when appointment is ${locked.workflowStatus}.`,
          },
        };
      }
      if (!locked.quotedHeadcount || locked.quotedHeadcount <= 0) {
        return {
          error: {
            status: 400,
            message: 'Headcount limit is not set on this quote yet. Please ask the admin to set it.',
          },
        };
      }

      const count = await tx.participant.count({ where: { leadId: locked.id } });
      if (count >= locked.quotedHeadcount) {
        return {
          error: {
            status: 400,
            message: `Participant limit reached (${locked.quotedHeadcount} max).`,
          },
        };
      }

      const dup = await tx.participant.findUnique({
        where: { leadId_email: { leadId: locked.id, email: trimmedEmail } },
      });
      if (dup) {
        return {
          error: {
            status: 409,
            message: 'A participant with this email is already added to this appointment.',
          },
        };
      }

      const created = await tx.participant.create({
        data: {
          leadId: locked.id,
          name: trimmedName,
          email: trimmedEmail,
          mobile: trimmedMobile,
          consent: true,
          consentAt: new Date(),
        },
      });
      return { participant: created };
    });

    if (result.error) {
      return res.status(result.error.status).json({ success: false, message: result.error.message });
    }
    return res.status(201).json({ success: true, participant: result.participant });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Duplicate email in this appointment.' });
    }
    console.error('Add participant error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to add participant.' });
  }
};

// PATCH /api/v1/training/me/appointments/:id/participants/:pid
const updateMyParticipant = async (req, res) => {
  try {
    const { name, email, mobile } = req.body || {};
    const trimmedName = typeof name === 'string' ? name.trim() : '';
    const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const trimmedMobile = typeof mobile === 'string' ? mobile.trim() || null : null;

    if (!trimmedName || trimmedName.length < 2) {
      return res.status(400).json({ success: false, message: 'Participant name is required.' });
    }
    if (!EMAIL_RE.test(trimmedEmail)) {
      return res.status(400).json({ success: false, message: 'A valid participant email is required.' });
    }

    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const lead = await db.lead.findUnique({ where: { id: req.params.id } });
    const check = checkOwnership(lead, userEmail);
    if (!check.ok) return res.status(check.status).json({ success: false, message: check.message });
    if (!EDITABLE_STAGES.includes(lead.workflowStatus)) {
      return res.status(400).json({ success: false, message: `Cannot edit participants when appointment is ${lead.workflowStatus}.` });
    }

    const existing = await db.participant.findFirst({ where: { id: req.params.pid, leadId: lead.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Participant not found.' });

    const updated = await db.participant.update({
      where: { id: existing.id },
      data: { name: trimmedName, email: trimmedEmail, mobile: trimmedMobile },
    });
    return res.status(200).json({ success: true, participant: updated });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ success: false, message: 'Another participant already uses this email.' });
    }
    console.error('Update participant error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update participant.' });
  }
};

// DELETE /api/v1/training/me/appointments/:id/participants/:pid
const deleteMyParticipant = async (req, res) => {
  try {
    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();
    const lead = await db.lead.findUnique({ where: { id: req.params.id } });
    const check = checkOwnership(lead, userEmail);
    if (!check.ok) return res.status(check.status).json({ success: false, message: check.message });
    if (!EDITABLE_STAGES.includes(lead.workflowStatus)) {
      return res.status(400).json({ success: false, message: `Cannot delete participants when appointment is ${lead.workflowStatus}.` });
    }

    const existing = await db.participant.findFirst({ where: { id: req.params.pid, leadId: lead.id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Participant not found.' });

    await db.participant.delete({ where: { id: existing.id } });
    return res.status(200).json({ success: true, deletedId: existing.id });
  } catch (error) {
    console.error('Delete participant error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete participant.' });
  }
};

// POST /api/v1/training/me/appointments/:id/participants/bulk (CSV upload)
const bulkAddParticipants = async (req, res) => {
  try {
    const { rows, consent } = req.body || {};
    if (consent !== true) {
      return res.status(400).json({ success: false, message: 'Please confirm that participants agreed to share their details.' });
    }
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ success: false, message: 'No rows provided.' });
    }
    if (rows.length > 500) {
      return res.status(400).json({ success: false, message: 'CSV upload is limited to 500 rows per request.' });
    }

    const db = getPrisma();
    const userEmail = String(req.admin?.email || '').trim().toLowerCase();

    const result = await db.$transaction(async (tx) => {
      const [locked] = await tx.$queryRaw`SELECT id, email, "workflowStatus", "quotedHeadcount" FROM "Lead" WHERE id = ${req.params.id} FOR UPDATE`;
      const check = checkOwnership(locked, userEmail);
      if (!check.ok) return { error: check };

      if (!EDITABLE_STAGES.includes(locked.workflowStatus)) {
        return { error: { status: 400, message: `Cannot upload participants when appointment is ${locked.workflowStatus}.` } };
      }
      if (!locked.quotedHeadcount || locked.quotedHeadcount <= 0) {
        return { error: { status: 400, message: 'Headcount limit is not set on this quote yet. Please ask the admin to set it.' } };
      }

      const existing = await tx.participant.findMany({ where: { leadId: locked.id }, select: { email: true } });
      const seenEmails = new Set(existing.map((e) => e.email.toLowerCase()));
      let remaining = locked.quotedHeadcount - existing.length;

      const added = [];
      const failed = [];

      for (let i = 0; i < rows.length; i += 1) {
        const rowNum = i + 1;
        const r = rows[i] || {};
        const name = typeof r.name === 'string' ? r.name.trim() : '';
        const email = typeof r.email === 'string' ? r.email.trim().toLowerCase() : '';
        const mobile = typeof r.mobile === 'string' ? r.mobile.trim() || null : null;

        if (!name || name.length < 2) {
          failed.push({ row: rowNum, email: email || '—', reason: 'Name is required.' });
          continue;
        }
        if (!EMAIL_RE.test(email)) {
          failed.push({ row: rowNum, email: email || '—', reason: 'Invalid email.' });
          continue;
        }
        if (seenEmails.has(email)) {
          failed.push({ row: rowNum, email, reason: 'Duplicate email.' });
          continue;
        }
        if (remaining <= 0) {
          failed.push({ row: rowNum, email, reason: `Limit reached (${locked.quotedHeadcount} max).` });
          continue;
        }

        const created = await tx.participant.create({
          data: { leadId: locked.id, name, email, mobile, consent: true, consentAt: new Date() },
        });
        seenEmails.add(email);
        remaining -= 1;
        added.push(created);
      }

      return { added, failed, limit: locked.quotedHeadcount };
    });

    if (result.error) {
      return res.status(result.error.status).json({ success: false, message: result.error.message });
    }
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Bulk add participants error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to process CSV rows.' });
  }
};

// GET /api/v1/training/admin/participants?leadId=...
const adminListParticipants = async (req, res) => {
  try {
    const db = getPrisma();
    const leadId = typeof req.query.leadId === 'string' && req.query.leadId ? req.query.leadId : undefined;
    const where = leadId ? { leadId } : {};
    const participants = await db.participant.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
      include: {
        lead: {
          select: { id: true, organisation: true, name: true, workflowStatus: true, quotedHeadcount: true },
        },
      },
    });
    return res.status(200).json({ success: true, participants });
  } catch (error) {
    console.error('Admin list participants error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load participants.' });
  }
};

// PATCH /api/v1/training/admin/participants/:id/attendance
const adminMarkAttendance = async (req, res) => {
  try {
    const attendance = String(req.body?.attendance || '').toUpperCase();
    if (!['PRESENT', 'ABSENT', 'UNMARKED'].includes(attendance)) {
      return res.status(400).json({ success: false, message: 'Attendance must be PRESENT, ABSENT, or UNMARKED.' });
    }
    const db = getPrisma();
    const updated = await db.participant.update({
      where: { id: req.params.id },
      data: { attendance },
    });
    return res.status(200).json({ success: true, participant: updated });
  } catch (error) {
    console.error('Mark participant attendance error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update attendance.' });
  }
};

// GET /api/v1/training/admin/participants/export?leadId=...
const adminExportParticipantsCsv = async (req, res) => {
  try {
    const db = getPrisma();
    const leadId = typeof req.query.leadId === 'string' && req.query.leadId ? req.query.leadId : undefined;
    const where = leadId ? { leadId } : {};
    const rows = await db.participant.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: { lead: { select: { organisation: true, name: true, workflowStatus: true } } },
    });
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['Appointment', 'Status', 'Name', 'Email', 'Mobile', 'Attendance', 'CertificateEligible'].join(',');
    const lines = rows.map((r) => [
      esc(r.lead?.organisation || r.lead?.name || ''),
      esc(r.lead?.workflowStatus || ''),
      esc(r.name),
      esc(r.email),
      esc(r.mobile || ''),
      esc(r.attendance),
      esc(r.attendance === 'PRESENT' ? 'YES' : 'NO'),
    ].join(','));
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="participants.csv"');
    return res.status(200).send([header, ...lines].join('\n'));
  } catch (error) {
    console.error('Export participants error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to export CSV.' });
  }
};

module.exports = {
  listMyParticipants,
  addMyParticipant,
  updateMyParticipant,
  deleteMyParticipant,
  bulkAddParticipants,
  adminListParticipants,
  adminMarkAttendance,
  adminExportParticipantsCsv,
};
