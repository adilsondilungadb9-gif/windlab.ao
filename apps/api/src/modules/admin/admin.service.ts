import { cachedRead, invalidateAfterWrite } from '../../lib/memory-cache.js'
import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import type { z } from 'zod'
import type { adminUserUpdateSchema } from './admin.schemas.js'

async function loadGetAdminOverview() {
  const now = new Date()
  const [members, activeMembers, moderators, admins, posts, projects, upcomingEvents, pendingReports] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { role: 'MODERATOR' } }),
    prisma.user.count({ where: { role: 'ADMIN' } }),
    prisma.post.count(),
    prisma.project.count(),
    prisma.event.count({ where: { status: 'UPCOMING', startsAt: { gte: now } } }),
    prisma.report.count({ where: { reviewedAt: null } }),
  ])
  return { members, activeMembers, moderators, admins, posts, projects, upcomingEvents, pendingReports }
}

export async function listAdminUsers(search = '') {
  const term = search.trim()
  const users = await prisma.user.findMany({
    where: term ? { OR: [
      { username: { contains: term, mode: 'insensitive' } },
      { email: { contains: term, mode: 'insensitive' } },
      { profile: { is: { fullName: { contains: term, mode: 'insensitive' } } } },
    ] } : undefined,
    select: {
      id: true, username: true, email: true, role: true, isActive: true, createdAt: true,
      profile: { select: { fullName: true, photoUrl: true, professionalArea: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })
  return users.map((user) => ({ ...user, createdAt: user.createdAt.toISOString() }))
}

async function writeUpdateAdminUser(userId: string, actorId: string, input: z.infer<typeof adminUserUpdateSchema>) {
  if (userId === actorId && (input.role !== undefined && input.role !== 'ADMIN' || input.isActive === false)) {
    throw new AppError(400, 'CANNOT_CHANGE_OWN_ADMIN_ACCESS', 'Não podes remover os teus próprios acessos de administrador nem desactivar a tua conta.')
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const target = await tx.user.findUnique({ where: { id: userId }, select: { id: true, role: true, isActive: true } })
      if (!target) throw new AppError(404, 'USER_NOT_FOUND', 'A conta não foi encontrada.')

      const removesAdmin = target.role === 'ADMIN' && input.role !== undefined && input.role !== 'ADMIN'
      const deactivatesAdmin = target.role === 'ADMIN' && input.isActive === false
      if ((removesAdmin || deactivatesAdmin) && await tx.user.count({ where: { role: 'ADMIN', isActive: true } }) <= 1) {
        throw new AppError(409, 'LAST_ADMIN_REQUIRED', 'A comunidade precisa de manter pelo menos um administrador activo.')
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: { ...(input.role !== undefined ? { role: input.role } : {}), ...(input.isActive !== undefined ? { isActive: input.isActive } : {}) },
        select: {
          id: true, username: true, email: true, role: true, isActive: true, createdAt: true,
          profile: { select: { fullName: true, photoUrl: true, professionalArea: true } },
        },
      })
      if (input.isActive === false) await tx.session.deleteMany({ where: { userId } })
      return { ...updated, createdAt: updated.createdAt.toISOString() }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      throw new AppError(409, 'ADMIN_UPDATE_CONFLICT', 'Outra alteração administrativa foi feita ao mesmo tempo. Actualiza a lista e tenta novamente.')
    }
    throw error
  }
}

export const getAdminOverview = cachedRead(loadGetAdminOverview, 10000, 1, "admin")
export const updateAdminUser = invalidateAfterWrite(writeUpdateAdminUser)
