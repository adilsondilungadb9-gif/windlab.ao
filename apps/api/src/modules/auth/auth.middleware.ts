import type { RequestHandler } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { AppError } from '../../lib/AppError.js'
import { clearSessionCookie, readSessionToken } from './auth.cookies.js'
import { getSession } from './auth.service.js'

export const requireAuth: RequestHandler = asyncHandler(async (req, res, next) => {
  const token = readSessionToken(req)
  if (!token) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')

  const session = await getSession(token)
  if (!session) {
    clearSessionCookie(res)
    throw new AppError(401, 'SESSION_EXPIRED', 'A tua sessão terminou. Inicia sessão novamente.')
  }

  req.auth = session
  next()
})
