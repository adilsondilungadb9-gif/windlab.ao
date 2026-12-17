import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { listPublicProfilesController, myProfileController, publicProfileController, updateMyProfileController } from './profile.controller.js'

export const profileRoutes = Router()

profileRoutes.get('/me', requireAuth, asyncHandler(myProfileController))
profileRoutes.get('/', requireAuth, asyncHandler(listPublicProfilesController))
profileRoutes.patch('/me', requireAuth, originGuard, asyncHandler(updateMyProfileController))
profileRoutes.get('/:username', asyncHandler(publicProfileController))
