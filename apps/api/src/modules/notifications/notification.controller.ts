import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import { listNotifications, markAllNotificationsRead, markNotificationRead } from './notification.service.js'

function currentUserId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

export async function listNotificationsController(req: Request, res: Response) {
  res.status(200).json({ data: await listNotifications(currentUserId(req)) })
}

export async function markNotificationReadController(req: Request, res: Response) {
  const value = Array.isArray(req.params.notificationId) ? req.params.notificationId[0] : req.params.notificationId
  if (!value || !/^[0-9a-f-]{36}$/i.test(value)) throw new AppError(400, 'INVALID_NOTIFICATION_ID', 'O identificador da notificação não é válido.')
  await markNotificationRead(currentUserId(req), value)
  res.status(200).json({ data: { read: true } })
}

export async function markAllNotificationsReadController(req: Request, res: Response) {
  await markAllNotificationsRead(currentUserId(req))
  res.status(200).json({ data: { read: true } })
}
