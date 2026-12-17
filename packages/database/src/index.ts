export { Prisma, PrismaClient } from '../generated/client/index.js'

import { PrismaClient } from '../generated/client/index.js'

const globalForPrisma = globalThis as unknown as { windlabPrisma?: PrismaClient }

export const prisma = globalForPrisma.windlabPrisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.windlabPrisma = prisma
