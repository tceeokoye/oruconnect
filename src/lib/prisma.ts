import { PrismaClient } from '@prisma/client';
import { resolveMongoUri } from '@/lib/mongodb-uri';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const mongoUri = process.env.MONGODB_URI;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(mongoUri ? { datasources: { db: { url: resolveMongoUri(mongoUri) } } } : {}),
    log: ['query'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
