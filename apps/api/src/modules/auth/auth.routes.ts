import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { loginController, logoutController, meController, registerController } from './auth.controller.js'
import { requireAuth } from './auth.middleware.js'

export const authRoutes = Router()
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: { code: 'TOO_MANY_ATTEMPTS', message: 'Demasiadas tentativas. Tenta novamente mais tarde.' } },
})

authRoutes.post('/register', authLimiter, originGuard, asyncHandler(registerController))
authRoutes.post('/login', authLimiter, originGuard, asyncHandler(loginController))
authRoutes.get('/me', requireAuth, meController)
authRoutes.post('/logout', originGuard, asyncHandler(logoutController))
