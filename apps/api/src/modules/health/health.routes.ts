import { Router } from 'express'
import { healthController, readinessController } from './health.controller.js'

export const healthRoutes = Router()
healthRoutes.get('/', healthController)
healthRoutes.get('/ready', readinessController)
