import type { Request, Response } from 'express'
import { z } from 'zod'
import { AppError } from '../../lib/AppError.js'
import { createProjectSchema, projectIdSchema } from './project.schemas.js'
import { deleteProject, inviteToProject, listProjectInvitations, respondToInvitation, updateProject } from './project-management.service.js'
import { removeProjectCover, uploadProjectCover } from './project-storage.service.js'

function userId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

function id(value: string | string[] | undefined) {
  const parsed = projectIdSchema.safeParse(Array.isArray(value) ? value[0] : value)
  if (!parsed.success) throw new AppError(400, 'INVALID_ID', 'Identificador inválido.')
  return parsed.data
}

export async function updateProjectController(req: Request, res: Response) {
  const parsed = createProjectSchema.extend({ removeCover: z.boolean().optional() }).safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Verifica os dados do projecto.', parsed.error.issues)
  const projectId = id(req.params.projectId)
  const ownerId = userId(req)
  const cover = parsed.data.coverData ? await uploadProjectCover(ownerId, parsed.data.coverData) : null
  try {
    const result = await updateProject(ownerId, projectId, parsed.data, cover ? cover.url : parsed.data.removeCover ? null : undefined)
    res.json({ data: result })
  } catch (error) {
    if (cover) await removeProjectCover(cover.path)
    throw error
  }
}

export async function deleteProjectController(req: Request, res: Response) {
  res.json({ data: await deleteProject(userId(req), id(req.params.projectId)) })
}

export async function inviteProjectController(req: Request, res: Response) {
  const parsed = z.object({ username: z.string().trim().min(2).max(80).transform((value) => value.replace(/^@/, '').toLowerCase()) }).safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Indica o username do membro.')
  res.status(201).json({ data: await inviteToProject(userId(req), id(req.params.projectId), parsed.data.username) })
}

export async function listInvitationsController(req: Request, res: Response) {
  res.json({ data: { invitations: await listProjectInvitations(userId(req)) } })
}

export async function respondInvitationController(req: Request, res: Response) {
  const parsed = z.object({ accept: z.boolean() }).safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Resposta inválida.')
  res.json({ data: await respondToInvitation(userId(req), id(req.params.invitationId), parsed.data.accept) })
}
