import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import { getAdminOverview, listAdminUsers, updateAdminUser } from './admin.service.js'
import { adminUserIdSchema, adminUserUpdateSchema } from './admin.schemas.js'

function actorId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

export async function adminOverviewController(_req: Request, res: Response) {
  res.status(200).json({ data: { overview: await getAdminOverview() } })
}

export async function adminUsersController(req: Request, res: Response) {
  const search = req.query.search
  if (search !== undefined && typeof search !== 'string') throw new AppError(400, 'INVALID_SEARCH', 'O termo de pesquisa não é válido.')
  if (typeof search === 'string' && search.trim().length > 80) throw new AppError(400, 'INVALID_SEARCH', 'A pesquisa deve ter no máximo 80 caracteres.')
  res.status(200).json({ data: { users: await listAdminUsers(typeof search === 'string' ? search : '') } })
}

export async function updateAdminUserController(req: Request, res: Response) {
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId
  const id = adminUserIdSchema.safeParse(rawId)
  const input = adminUserUpdateSchema.safeParse(req.body)
  if (!id.success) throw new AppError(400, 'INVALID_USER_ID', 'O identificador da conta não é válido.')
  if (!input.success) throw new AppError(400, 'INVALID_ADMIN_UPDATE', 'Indica um papel ou estado de conta válido.', input.error.issues)
  res.status(200).json({ data: { user: await updateAdminUser(id.data, actorId(req), input.data) } })
}
