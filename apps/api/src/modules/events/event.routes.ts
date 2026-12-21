import type { RequestHandler } from 'express'
import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { AppError } from '../../lib/AppError.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { createEventController, deleteEventController, listEventsController, setEventRegistrationController, updateEventController } from './event.controller.js'

const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.auth?.user.role !== 'ADMIN') return next(new AppError(403, 'ADMIN_REQUIRED', 'Só um administrador pode criar eventos.'))
  next()
}

export const eventRoutes = Router()

eventRoutes.use(requireAuth)
eventRoutes.get('/', asyncHandler(listEventsController))
eventRoutes.post('/', originGuard, requireAdmin, asyncHandler(createEventController))
eventRoutes.patch('/:eventId', originGuard, requireAdmin, asyncHandler(updateEventController))
eventRoutes.delete('/:eventId', originGuard, requireAdmin, asyncHandler(deleteEventController))
eventRoutes.put('/:eventId/registration', originGuard, asyncHandler(setEventRegistrationController))
