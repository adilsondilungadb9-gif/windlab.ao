import { invalidateReadCaches } from '../../lib/memory-cache.js'
import type { Request, Response } from 'express'
import { prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { createNotification } from '../notifications/notification.service.js'

async function relationshipTarget(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  const username = String(req.params.username).toLowerCase()
  const target = await prisma.user.findFirst({ where: { username, isActive: true }, select: { id: true } })
  if (!target) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Este membro não foi encontrado.')
  return { userId: req.auth.user.id, targetId: target.id }
}

export async function getRelationship(req: Request, res: Response) {
  const { userId, targetId } = await relationshipTarget(req)
  if (userId === targetId) {
    res.json({ data: { ownProfile: true, following: false, connection: null } })
    return
  }
  const [follow, outgoing, incoming] = await Promise.all([
    prisma.follow.findUnique({ where: { followerId_followedId: { followerId: userId, followedId: targetId } } }),
    prisma.connection.findUnique({ where: { senderId_receiverId: { senderId: userId, receiverId: targetId } } }),
    prisma.connection.findUnique({ where: { senderId_receiverId: { senderId: targetId, receiverId: userId } } }),
  ])
  const connection = outgoing?.status === 'ACCEPTED' || incoming?.status === 'ACCEPTED' ? 'CONNECTED'
    : incoming?.status === 'PENDING' ? 'RECEIVED' : outgoing?.status === 'PENDING' ? 'PENDING' : null
  res.json({ data: { ownProfile: false, following: Boolean(follow), connection } })
}

export async function setFollowing(req: Request, res: Response) {
  const { userId, targetId } = await relationshipTarget(req)
  if (userId === targetId) throw new AppError(400, 'CANNOT_FOLLOW_SELF', 'Não podes seguir o teu próprio perfil.')
  const where = { followerId: userId, followedId: targetId }
  const following = req.method === 'PUT'
  if (following) {
    await prisma.$transaction(async (tx) => {
      const inserted = await tx.follow.createMany({ data: [where], skipDuplicates: true })
      if (!inserted.count) return
      const follower = await tx.user.findUnique({ where: { id: userId }, select: { username: true, profile: { select: { fullName: true } } } })
      await createNotification(tx, {
        userId: targetId,
        title: 'Novo seguidor',
        body: (follower?.profile?.fullName ?? follower?.username ?? 'Um membro') + ' começou a seguir-te na WindLab.',
      })
    })
  } else await prisma.follow.deleteMany({ where })
  invalidateReadCaches("profiles", "feed")
  res.json({ data: { following } })
}
