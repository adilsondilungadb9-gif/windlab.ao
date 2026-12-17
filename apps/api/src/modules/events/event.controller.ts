import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import { createEvent, listEvents, setEventRegistration } from './event.service.js'
import { createEventSchema, eventIdSchema, registrationSchema } from './event.schemas.js'

function currentUserId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

export async function listEventsController(req: Request, res: Response) {
  res.status(200).json({ data: { events: await listEvents(currentUserId(req)) } })
}

export async function createEventController(req: Request, res: Response) {
  const parsed = createEventSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifica os dados do evento.', parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })))
  }
  res.status(201).json({ data: { event: await createEvent(parsed.data) } })
}

export async function setEventRegistrationController(req: Request, res: Response) {
  const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId
  const parsedId = eventIdSchema.safeParse(eventId)
  const parsedBody = registrationSchema.safeParse(req.body)
  if (!parsedId.success || !parsedBody.success) throw new AppError(400, 'VALIDATION_ERROR', 'O pedido de inscrição não é válido.')
  res.status(200).json({ data: await setEventRegistration(currentUserId(req), parsedId.data, parsedBody.data.registered) })
}
