import { Router } from 'express'
import { AppError } from '../../lib/AppError.js'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import {
  completeLearningStepController,
  createLearningTrackController,
  enrollLearningTrackController,
  learningHomeController,
  learningPeersController,
  publishLearningTrackController,
  submitLearningProjectController,
} from './learning.controller.js'

const requireAdmin: import('express').RequestHandler = (req, _res, next) => {
  if (req.auth?.user.role !== 'ADMIN') return next(new AppError(403, 'ADMIN_REQUIRED', 'Só um administrador pode gerir trilhas.'))
  next()
}

export const learningRoutes = Router()
learningRoutes.use(requireAuth)
learningRoutes.get('/', asyncHandler(learningHomeController))
learningRoutes.post('/tracks', requireAdmin, originGuard, asyncHandler(createLearningTrackController))
learningRoutes.patch('/tracks/:trackId', requireAdmin, originGuard, asyncHandler(publishLearningTrackController))
learningRoutes.post('/tracks/:trackId/enroll', originGuard, asyncHandler(enrollLearningTrackController))
learningRoutes.get('/tracks/:trackId/peers', asyncHandler(learningPeersController))
learningRoutes.post('/steps/:stepId/complete', originGuard, asyncHandler(completeLearningStepController))
learningRoutes.post('/steps/:stepId/submissions', originGuard, asyncHandler(submitLearningProjectController))
