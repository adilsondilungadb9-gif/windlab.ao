import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import { decideConnection, listConnections, removeConnection, requestConnection } from './connection.service.js'
import { connectionDecisionSchema, connectionIdSchema, connectionUsernameSchema } from './connection.schemas.js'

function currentUserId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

export async function listConnectionsController(req: Request, res: Response) {
  res.status(200).json({ data: await listConnections(currentUserId(req)) })
}

export async function requestConnectionController(req: Request, res: Response) {
  const value = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username
  const parsed = connectionUsernameSchema.safeParse(value)
  if (!parsed.success) throw new AppError(400, 'INVALID_USERNAME', 'O nome de utilizador não é válido.')
  res.status(201).json({ data: { connection: await requestConnection(currentUserId(req), parsed.data) } })
}

function parseConnectionId(req: Request) {
  const value = Array.isArray(req.params.connectionId) ? req.params.connectionId[0] : req.params.connectionId
  const parsed = connectionIdSchema.safeParse(value)
  if (!parsed.success) throw new AppError(400, 'INVALID_CONNECTION_ID', 'O identificador da ligação não é válido.')
  return parsed.data
}

export async function decideConnectionController(req: Request, res: Response) {
  const parsed = connectionDecisionSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Escolhe aceitar ou rejeitar o pedido.')
  res.status(200).json({ data: { connection: await decideConnection(currentUserId(req), parseConnectionId(req), parsed.data.status) } })
}

export async function removeConnectionController(req: Request, res: Response) {
  res.status(200).json({ data: await removeConnection(currentUserId(req), parseConnectionId(req)) })
}
