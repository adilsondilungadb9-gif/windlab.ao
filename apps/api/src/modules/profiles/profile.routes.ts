import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { listPublicProfilesController, myProfileController, publicProfileController, recentMemberAvatarsController, updateMyProfileController, uploadMyProfilePhotoController } from './profile.controller.js'
import { getRelationship, setFollowing } from './profile-relationships.js'

export const profileRoutes = Router()

profileRoutes.get('/me', requireAuth, asyncHandler(myProfileController))
profileRoutes.get('/recent-members', asyncHandler(recentMemberAvatarsController))
profileRoutes.post('/me/photo', requireAuth, originGuard, asyncHandler(uploadMyProfilePhotoController))
profileRoutes.get('/', requireAuth, asyncHandler(listPublicProfilesController))
profileRoutes.patch('/me', requireAuth, originGuard, asyncHandler(updateMyProfileController))
profileRoutes.get('/:username/relationship', requireAuth, asyncHandler(getRelationship))
profileRoutes.put('/:username/follow', requireAuth, originGuard, asyncHandler(setFollowing))
profileRoutes.delete('/:username/follow', requireAuth, originGuard, asyncHandler(setFollowing))
profileRoutes.get('/:username', asyncHandler(publicProfileController))
