import type { CookieOptions, Request, Response } from 'express'
import { env } from '../../config/env.js'

function cookieOptions(expires?: Date): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/api/v1',
    ...(expires ? { expires } : {}),
  }
}

export function readSessionToken(req: Request): string | undefined {
  const cookieName = `${env.SESSION_COOKIE_NAME}=`
  const pair = req.headers.cookie?.split(';').map((cookie) => cookie.trim()).find((cookie) => cookie.startsWith(cookieName))
  return pair?.slice(cookieName.length)
}

export function setSessionCookie(res: Response, token: string, expiresAt: Date) {
  res.cookie(env.SESSION_COOKIE_NAME, token, cookieOptions(expiresAt))
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(env.SESSION_COOKIE_NAME, cookieOptions())
}
