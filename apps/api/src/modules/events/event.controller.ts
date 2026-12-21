import type { Request, Response } from 'express'
import { AppError } from '../../lib/AppError.js'
import { createEvent, deleteEvent, listEvents, setEventRegistration, updateEvent } from './event.service.js'
import { createEventSchema, eventIdSchema, registrationSchema, updateEventSchema } from './event.schemas.js'
import { deleteEventFlyerIfManaged, uploadEventFlyer } from './event-storage.service.js'

function currentUserId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

export async function listEventsController(req: Request, res: Response) {
  res.status(200).json({ data: { events: await listEvents(currentUserId(req), req.auth?.user.role === 'ADMIN') } })
}

export async function createEventController(req: Request, res: Response) {
  const parsed = createEventSchema.safeParse(req.body)
  if (!parsed.success) {
    const labels: Record<string, string> = { title: 'Nome', description: 'Descrição', category: 'Categoria', startsAt: 'Data e hora', priceKz: 'Preço', paymentExpress: 'Express ou IBAN', meetingUrl: 'Ligação' }
    const fields = [...new Set(parsed.error.issues.map((issue) => labels[String(issue.path[0])] ?? 'Dados da actividade'))]
    throw new AppError(400, 'VALIDATION_ERROR', `Verifica os seguintes campos: ${fields.join(', ')}.`)
  }
  const adminId = currentUserId(req)
  const flyerUrl = parsed.data.flyerData ? await uploadEventFlyer(adminId, parsed.data.flyerData) : null
  try {
    const event = await createEvent(adminId, parsed.data, flyerUrl)
    res.status(201).json({ data: { event } })
  } catch (error) {
    if (flyerUrl) await deleteEventFlyerIfManaged(adminId, flyerUrl)
    throw error
  }
}

export async function setEventRegistrationController(req: Request, res: Response) {
  const eventId = Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId
  const parsedId = eventIdSchema.safeParse(eventId)
  const parsedBody = registrationSchema.safeParse(req.body)
  if (!parsedId.success || !parsedBody.success) throw new AppError(400, 'VALIDATION_ERROR', 'O pedido de inscrição não é válido.')
  res.status(200).json({ data: await setEventRegistration(currentUserId(req), parsedId.data, parsedBody.data) })
}

function managedEventId(req: Request) {
  const parsed = eventIdSchema.safeParse(Array.isArray(req.params.eventId) ? req.params.eventId[0] : req.params.eventId)
  if (!parsed.success) throw new AppError(400, 'INVALID_ID', 'Identificador da actividade inválido.')
  return parsed.data
}

export async function updateEventController(req: Request, res: Response) {
  const parsed = updateEventSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Verifica os dados da actividade.', parsed.error.issues)
  const userId = currentUserId(req)
  const eventId = managedEventId(req)
  const flyerUrl = parsed.data.flyerData ? await uploadEventFlyer(userId, parsed.data.flyerData) : undefined
  try {
    const result = await updateEvent(userId, eventId, parsed.data, flyerUrl ?? (parsed.data.removeFlyer ? null : undefined))
    res.json({ data: result })
  } catch (error) {
    if (flyerUrl) await deleteEventFlyerIfManaged(userId, flyerUrl)
    throw error
  }
}

export async function deleteEventController(req: Request, res: Response) {
  res.json({ data: await deleteEvent(managedEventId(req)) })
}
