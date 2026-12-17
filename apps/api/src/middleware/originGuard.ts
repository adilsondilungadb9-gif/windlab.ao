import type { RequestHandler } from 'express'
import { env } from '../config/env.js'
import { AppError } from '../lib/AppError.js'

export const originGuard: RequestHandler = (req, _res, next) => {
  const origin = req.get('origin')
  let isLocalDevelopmentOrigin = false
  if (origin && env.NODE_ENV === 'development') {
    try {
      const hostname = new URL(origin).hostname
      isLocalDevelopmentOrigin = hostname === 'localhost' || hostname === '127.0.0.1'
    } catch {
      isLocalDevelopmentOrigin = false
    }
  }
  if (origin && origin !== env.WEB_ORIGIN && !isLocalDevelopmentOrigin) {
    next(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'Este pedido não é permitido.'))
    return
  }
  next()
}
