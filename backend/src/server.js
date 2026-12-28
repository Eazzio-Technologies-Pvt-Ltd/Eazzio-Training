const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { PrismaClient } = require('@prisma/client');
const trainingRoutes = require('./routes/trainingRoutes');
const { requestLogger } = require('./middleware/requestLogger');

dotenv.config();

const prisma = new PrismaClient();
const app = express();
app.use(requestLogger);

// Security headers (including baseline CSP)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: https:; frame-ancestors 'none';");
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});
const PORT = process.env.PORT || 5000;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: ALLOWED_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  })
);
app.use(express.json({ limit: '8mb' }));

// Deep health check (verifies PostgreSQL connectivity)
app.get('/api/v1/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return res.status(200).json({ status: 'OK', db: 'connected', service: 'eazzio-training-backend' });
  } catch (err) {
    console.error(JSON.stringify({ level: 'error', event: 'health_db_failed', message: err.message }));
    return res.status(503).json({ status: 'DEGRADED', db: 'disconnected', service: 'eazzio-training-backend' });
  }
});

app.use('/api/v1/training', trainingRoutes);

// Global error handler (structured log ready for Sentry / error sink)
app.use((err, req, res, _next) => {
  console.error(JSON.stringify({
    ts: new Date().toISOString(),
    level: 'error',
    requestId: req.requestId || null,
    method: req.method,
    path: req.originalUrl?.split('?')[0],
    message: err.message || 'Unhandled server error',
  }));
  res.status(err.status || 500).json({ success: false, message: 'Internal server error.' });
});

const server = app.listen(PORT, () => {
  console.log(`Eazzio Training API running on port ${PORT}`);
});

// Graceful shutdown
function shutdown(signal) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), level: 'info', event: 'shutdown_start', signal }));
  server.close(async () => {
    await prisma.$disconnect().catch(() => {});
    console.log(JSON.stringify({ ts: new Date().toISOString(), level: 'info', event: 'shutdown_complete' }));
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
