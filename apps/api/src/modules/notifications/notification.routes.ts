import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { listNotificationsController, markAllNotificationsReadController, markNotificationReadController } from './notification.controller.js'

export const notificationRoutes = Router()
notificationRoutes.use(requireAuth)
notificationRoutes.get('/', asyncHandler(listNotificationsController))
notificationRoutes.patch('/read-all', originGuard, asyncHandler(markAllNotificationsReadController))
notificationRoutes.patch('/:notificationId/read', originGuard, asyncHandler(markNotificationReadController))
