import { prisma } from '@windlab/database'

export function getHealth() {
  return {
    status: 'ok',
    service: 'windlab-api',
    timestamp: new Date().toISOString(),
  }
}

export async function getReadiness() {
  await prisma.$queryRaw`SELECT 1`
  return { status: 'ready', database: 'connected' }
}
