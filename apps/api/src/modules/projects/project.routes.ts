import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { applyToProjectController, cancelProjectApplicationController, createProjectController, listProjectApplicationsController, listProjectsController, reviewProjectApplicationController } from './project.controller.js'

export const projectRoutes = Router()

projectRoutes.use(requireAuth)
projectRoutes.get('/', asyncHandler(listProjectsController))
projectRoutes.post('/', originGuard, asyncHandler(createProjectController))
projectRoutes.post('/:projectId/collaboration-requests', originGuard, asyncHandler(applyToProjectController))
projectRoutes.get('/:projectId/collaboration-requests', asyncHandler(listProjectApplicationsController))
projectRoutes.patch('/:projectId/collaboration-requests/:requestId', originGuard, asyncHandler(reviewProjectApplicationController))
projectRoutes.delete('/:projectId/collaboration-requests/:requestId', originGuard, asyncHandler(cancelProjectApplicationController))
