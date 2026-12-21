import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import { applyToProject, cancelProjectApplication, createProject, listProjectApplications, listProjects, reviewProjectApplication } from './project.service.js'
import { collaborationRequestIdSchema, collaborationRequestStatusSchema, createCollaborationRequestSchema, createProjectSchema, projectIdSchema } from './project.schemas.js'
import { removeProjectCover, uploadProjectCover } from './project-storage.service.js'

function currentUserId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

export async function listProjectsController(req: Request, res: Response) {
  res.status(200).json({ data: { projects: await listProjects(currentUserId(req)) } })
}

export async function createProjectController(req: Request, res: Response) {
  const parsed = createProjectSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifica os dados do projecto.', parsed.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })))
  }
  const userId = currentUserId(req)
  const cover = parsed.data.coverData ? await uploadProjectCover(userId, parsed.data.coverData) : null
  try {
    const project = await createProject(userId, parsed.data, cover?.url ?? null)
    res.status(201).json({ data: { project } })
  } catch (error) {
    if (cover) await removeProjectCover(cover.path)
    throw error
  }
}

function routeUuid(value: string | string[] | undefined, schema: typeof projectIdSchema, label: string) {
  const parsed = schema.safeParse(Array.isArray(value) ? value[0] : value)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', `O identificador ${label} não é válido.`)
  return parsed.data
}

export async function applyToProjectController(req: Request, res: Response) {
  const projectId = routeUuid(req.params.projectId, projectIdSchema, 'do projecto')
  const parsed = createCollaborationRequestSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Escreve uma mensagem de candidatura válida.', parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })))
  res.status(201).json({ data: { request: await applyToProject(currentUserId(req), projectId, parsed.data.message) } })
}

export async function listProjectApplicationsController(req: Request, res: Response) {
  const projectId = routeUuid(req.params.projectId, projectIdSchema, 'do projecto')
  res.status(200).json({ data: { requests: await listProjectApplications(currentUserId(req), projectId) } })
}

export async function reviewProjectApplicationController(req: Request, res: Response) {
  const projectId = routeUuid(req.params.projectId, projectIdSchema, 'do projecto')
  const requestId = routeUuid(req.params.requestId, collaborationRequestIdSchema, 'da candidatura')
  const parsed = collaborationRequestStatusSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Escolhe aceitar ou rejeitar a candidatura.')
  res.status(200).json({ data: { request: await reviewProjectApplication(currentUserId(req), projectId, requestId, parsed.data.status) } })
}

export async function cancelProjectApplicationController(req: Request, res: Response) {
  const projectId = routeUuid(req.params.projectId, projectIdSchema, 'do projecto')
  const requestId = routeUuid(req.params.requestId, collaborationRequestIdSchema, 'da candidatura')
  res.status(200).json({ data: await cancelProjectApplication(currentUserId(req), projectId, requestId) })
}
