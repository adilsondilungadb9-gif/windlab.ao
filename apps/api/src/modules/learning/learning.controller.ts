import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import {
  completeLearningStep,
  createLearningResource,
  createLearningTrack,
  enrollInTrack,
  getLearningHome,
  listLearningPeers,
  markLearningStepStudied,
  setLearningTrackPublished,
  setLearningResourcePublished,
  submitLearningProject,
} from './learning.service.js'
import { createLearningResourceSchema, createTrackSchema, enrollTrackSchema, markLearningStepStudiedSchema, submitLearningProjectSchema, updateLearningResourceSchema, updateTrackSchema } from './learning.schemas.js'
import { removeLearningResourceCover, uploadLearningResourceCover } from './learning-resource-storage.service.js'

function userId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

function routeId(value: string | string[] | undefined, label: string) {
  const id = Array.isArray(value) ? value[0] : value
  if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw new AppError(400, 'INVALID_ID', `O identificador ${label} não é válido.`)
  }
  return id
}

export async function learningHomeController(req: Request, res: Response) {
  const isAdmin = req.auth?.user.role === 'ADMIN'
  res.status(200).json({ data: await getLearningHome(userId(req), isAdmin) })
}

export async function createLearningTrackController(req: Request, res: Response) {
  const parsed = createTrackSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'INVALID_LEARNING_TRACK', 'Revê os dados e as etapas da trilha.', parsed.error.issues)
  const track = await createLearningTrack(userId(req), parsed.data)
  res.status(201).json({ data: { track } })
}

export async function publishLearningTrackController(req: Request, res: Response) {
  const trackId = routeId(req.params.trackId, 'da trilha')
  const parsed = updateTrackSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'INVALID_LEARNING_TRACK_UPDATE', 'Indica se a trilha deve ficar publicada ou em rascunho.')
  const track = await setLearningTrackPublished(trackId, parsed.data.isPublished)
  res.status(200).json({ data: { track } })
}

export async function createLearningResourceController(req: Request, res: Response) {
  const parsed = createLearningResourceSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'INVALID_LEARNING_RESOURCE', 'Revê o título, a descrição, a área e o link do material.', parsed.error.issues)
  const adminId = userId(req)
  const cover = parsed.data.coverData ? await uploadLearningResourceCover(adminId, parsed.data.coverData) : null
  try {
    const resource = await createLearningResource(adminId, parsed.data, cover?.url ?? null)
    res.status(201).json({ data: { resource } })
  } catch (error) {
    if (cover) await removeLearningResourceCover(cover.path)
    throw error
  }
}

export async function publishLearningResourceController(req: Request, res: Response) {
  const resourceId = routeId(req.params.resourceId, 'do material')
  const parsed = updateLearningResourceSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'INVALID_LEARNING_RESOURCE_UPDATE', 'Indica se o material deve ficar publicado ou oculto.')
  const resource = await setLearningResourcePublished(resourceId, parsed.data.isPublished)
  res.status(200).json({ data: { resource } })
}

export async function enrollLearningTrackController(req: Request, res: Response) {
  const trackId = routeId(req.params.trackId, 'da trilha')
  const parsed = enrollTrackSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'INVALID_LEARNING_PLAN', 'Indica o teu nível e tempo disponível por semana.', parsed.error.issues)
  const enrollment = await enrollInTrack(userId(req), trackId, parsed.data)
  res.status(200).json({ data: { enrollment } })
}

export async function completeLearningStepController(req: Request, res: Response) {
  const stepId = routeId(req.params.stepId, 'da etapa')
  res.status(200).json({ data: await completeLearningStep(userId(req), stepId) })
}

export async function markLearningStepStudiedController(req: Request, res: Response) {
  const stepId = routeId(req.params.stepId, 'da etapa')
  const parsed = markLearningStepStudiedSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'INVALID_LEARNING_STEP_MARK', 'Indica se já estudaste esta etapa.')
  res.status(200).json({ data: await markLearningStepStudied(userId(req), stepId, parsed.data.studied) })
}

export async function submitLearningProjectController(req: Request, res: Response) {
  const stepId = routeId(req.params.stepId, 'da etapa')
  const parsed = submitLearningProjectSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'INVALID_LEARNING_PROJECT', 'Revê o título, a descrição e o link do projecto.', parsed.error.issues)
  res.status(201).json({ data: await submitLearningProject(userId(req), stepId, parsed.data) })
}

export async function learningPeersController(req: Request, res: Response) {
  const trackId = routeId(req.params.trackId, 'da trilha')
  res.status(200).json({ data: { peers: await listLearningPeers(userId(req), trackId) } })
}
