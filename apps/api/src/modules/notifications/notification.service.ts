import { prisma, type Prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'

export async function createNotification(tx: Prisma.TransactionClient, input: { userId: string; title: string; body: string }) {
  await tx.notification.create({ data: input })
}

export async function listNotifications(userId: string) {
  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 50,
      select: { id: true, title: true, body: true, readAt: true, createdAt: true },
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ])
  return {
    notifications: notifications.map((item) => ({ ...item, readAt: item.readAt?.toISOString() ?? null, createdAt: item.createdAt.toISOString() })),
    unreadCount,
  }
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const result = await prisma.notification.updateMany({
    where: { id: notificationId, userId, readAt: null }, data: { readAt: new Date() },
  })
  if (!result.count) {
    const exists = await prisma.notification.findFirst({ where: { id: notificationId, userId }, select: { id: true } })
    if (!exists) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Esta notificação não foi encontrada.')
  }
}

export async function markAllNotificationsRead(userId: string) {
  await prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } })
}
