const { PrismaClient } = require('@prisma/client');

// Shared PrismaClient singleton to prevent exhausting PostgreSQL/NeonDB connections.
const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.__eazzioPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__eazzioPrisma = prisma;
}

module.exports = { prisma };
