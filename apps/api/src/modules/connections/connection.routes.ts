import { Router } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { decideConnectionController, listConnectionsController, removeConnectionController, requestConnectionController } from './connection.controller.js'

export const connectionRoutes = Router()
connectionRoutes.use(requireAuth)
connectionRoutes.get('/', asyncHandler(listConnectionsController))
connectionRoutes.post('/:username', originGuard, asyncHandler(requestConnectionController))
connectionRoutes.patch('/:connectionId', originGuard, asyncHandler(decideConnectionController))
connectionRoutes.delete('/:connectionId', originGuard, asyncHandler(removeConnectionController))
