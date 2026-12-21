import { Router } from 'express'
import { AppError } from '../../lib/AppError.js'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { adminOverviewController, adminUsersController, updateAdminUserController } from './admin.controller.js'

const requireAdmin: import('express').RequestHandler = (req, _res, next) => {
  if (req.auth?.user.role !== 'ADMIN') return next(new AppError(403, 'ADMIN_REQUIRED', 'Só um administrador pode aceder a esta área.'))
  next()
}

export const adminRoutes = Router()
adminRoutes.use(requireAuth, requireAdmin)
adminRoutes.get('/overview', asyncHandler(adminOverviewController))
adminRoutes.get('/users', asyncHandler(adminUsersController))
adminRoutes.patch('/users/:userId', originGuard, asyncHandler(updateAdminUserController))
