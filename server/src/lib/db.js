import { PrismaClient } from '@prisma/client'

/**
 * Singleton Prisma client — avoids exhausting DB connections during hot reload in dev.
 * Connections open lazily on the first query; no eager $connect to keep imports quiet in CI lint.
 */

const globalForPrisma = globalThis

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
