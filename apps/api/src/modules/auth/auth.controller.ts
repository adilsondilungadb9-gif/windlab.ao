import type { Request, Response } from 'express'
import { ZodError } from 'zod'
import { AppError } from '../../lib/AppError.js'
import { clearSessionCookie, readSessionToken, setSessionCookie } from './auth.cookies.js'
import { loginSchema, registerSchema } from './auth.schemas.js'
import { login, register, revokeSession } from './auth.service.js'

function validationError(error: ZodError) {
  return new AppError(400, 'VALIDATION_ERROR', 'Verifica os dados do formulário.', error.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  })))
}

export async function registerController(req: Request, res: Response) {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) throw validationError(parsed.error)
  const result = await register(parsed.data)
  setSessionCookie(res, result.token, result.expiresAt)
  res.status(201).json({ data: { user: result.user } })
}

export async function loginController(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) throw validationError(parsed.error)
  const result = await login(parsed.data)
  setSessionCookie(res, result.token, result.expiresAt)
  res.status(200).json({ data: { user: result.user } })
}

export function meController(req: Request, res: Response) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  res.status(200).json({ data: { user: req.auth.user } })
}

export async function logoutController(req: Request, res: Response) {
  await revokeSession(readSessionToken(req))
  clearSessionCookie(res)
  res.status(204).end()
}
