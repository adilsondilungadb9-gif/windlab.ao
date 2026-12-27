import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import {
  completeLearningStep,
  createLearningTrack,
  enrollInTrack,
  getLearningHome,
  listLearningPeers,
  setLearningTrackPublished,
  submitLearningProject,
} from './learning.service.js'
import { createTrackSchema, enrollTrackSchema, submitLearningProjectSchema, updateTrackSchema } from './learning.schemas.js'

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
