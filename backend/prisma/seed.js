const { PrismaClient } = require('@prisma/client');
const { hashPassword } = require('../src/middleware/auth');

if (process.env.NODE_ENV === 'production' && process.env.ALLOW_PROD_SEED !== 'true') {
  console.error('Refusing to run seed.js in production (set ALLOW_PROD_SEED=true only if intentional).');
  process.exit(1);
}

const prisma = new PrismaClient();

async function main() {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;

  const sessions = [
    {
      slug: 'ai-placement-prep-lab',
      title: 'Eazzio AI & Placement Prep Lab',
      track: 'WEBINAR',
      description: 'ATS resume workflows, AI mock interviews, and LinkedIn profile optimization.',
      outcomes: '• Build an ATS-ready resume using AI\n• Practice structured mock interviews\n• Optimize your LinkedIn workflow',
      agenda: '7:30 PM — ATS Resume Audit\n8:15 PM — Live AI Mock Interviews\n9:00 PM — Q&A & Voucher Briefing',
      mode: 'ONLINE',
      venue: null,
      trainerName: 'TBD (Placeholder)',
      startAt: new Date(now + 3 * day),
      endAt: new Date(now + 3 * day + 2 * 60 * 60 * 1000),
      pricePaise: 19900,
      currency: 'INR',
      capacity: 100,
      status: 'PUBLISHED',
      meetingLink: 'https://meet.google.com/placeholder-link',
    },
    {
      slug: 'python-web-dev-mini-project',
      title: 'Python / Web Dev Mini-Project in 1 Day',
      track: 'SEMINAR',
      description: 'Build a complete portfolio mini-project live in 3 hours with hands-on mentorship.',
      outcomes: '• Ship a live portfolio project in 3 hours\n• Learn deployment basics\n• Peer & mentor feedback',
      agenda: '10:00 AM — Architecture & Setup\n11:00 AM — Hands-on Build\n12:30 PM — Demo & Wrap-up',
      mode: 'ONSITE',
      venue: 'Jamshedpur (Venue TBD)',
      trainerName: 'TBD (Placeholder)',
      startAt: new Date(now + 7 * day),
      endAt: new Date(now + 7 * day + 3 * 60 * 60 * 1000),
      pricePaise: 39900,
      currency: 'INR',
      capacity: 40,
      status: 'PUBLISHED',
    },
    {
      slug: 'ai-billing-gst-payroll-sme',
      title: 'AI + Billing, GST & Payroll Automation for SMEs',
      track: 'CORPORATE',
      description: 'Practical Excel and Tally workflows with a live Eazzio Books & Payroll demo.',
      outcomes: '• Automate repetitive Excel & Tally tasks\n• Streamline GST & payroll workflows\n• Live Eazzio software walkthrough',
      agenda: 'Module 1 — AI for Accounts & HR\nModule 2 — GST & Payroll Workflows\nModule 3 — Eazzio Demo & Q&A',
      mode: 'HYBRID',
      venue: 'Jamshedpur / Ranchi / Live Online',
      trainerName: 'TBD (Placeholder)',
      startAt: new Date(now + 10 * day),
      endAt: new Date(now + 10 * day + 4 * 60 * 60 * 1000),
      pricePaise: 500000,
      currency: 'INR',
      capacity: 25,
      status: 'PUBLISHED',
    },
  ];

  for (const s of sessions) {
    await prisma.session.upsert({
      where: { slug: s.slug },
      update: {},
      create: s,
    });
  }

  const demoUsers = [
    { email: 'admin@eazzio.local', name: 'Eazzio Admin', role: 'ADMIN', pass: 'Admin@12345' },
    { email: 'staff@eazzio.local', name: 'Eazzio Staff', role: 'STAFF', pass: 'Staff@12345' },
    { email: 'user@eazzio.local', name: 'Demo Learner', role: 'USER', pass: 'User@12345' },
  ];

  for (const u of demoUsers) {
    await prisma.adminUser.upsert({
      where: { email: u.email },
      update: {},
      create: {
        email: u.email,
        name: u.name,
        role: u.role,
        passwordHash: hashPassword(u.pass),
      },
    });
  }

  console.log('Seed complete: 3 sessions + 3 local demo accounts (ADMIN, STAFF, USER)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
