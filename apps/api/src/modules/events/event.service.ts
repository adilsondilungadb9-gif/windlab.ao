import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import type { CreateEventInput } from './event.schemas.js'
import { deleteManagedStorageMedia, resolveStorageMedia } from '../../lib/storage-media.js'
import { MemoryCache } from '../../lib/memory-cache.js'

const eventInclude = (userId: string) => ({
  _count: { select: { registrations: true } },
  registrations: { where: { userId }, select: { id: true }, take: 1 },
}) satisfies Prisma.EventInclude

function serializeEvent(event: Prisma.EventGetPayload<{ include: { _count: { select: { registrations: true } } } }>, registeredByMe = false) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    imageUrl: event.imageUrl,
    startsAt: event.startsAt.toISOString(),
    maxAttendees: event.maxAttendees,
    isPaid: event.isPaid,
    priceKz: event.priceKz,
    paymentExpress: event.paymentExpress,
    paymentIban: event.paymentIban,
    location: event.location,
    meetingUrl: event.meetingUrl,
    category: event.category,
    status: event.status,
    registrationsCount: event._count.registrations,
    registeredByMe,
  }
}

type SharedEvent = Awaited<ReturnType<typeof resolveEventImages>>[number]
const eventListCache = new MemoryCache<SharedEvent[]>(30_000, 2)

async function resolveEventImages(events: ReturnType<typeof serializeEvent>[]) {
  const urls = await resolveStorageMedia(events.map((event) => event.imageUrl))
  return events.map((event) => ({
    ...event, imageUrl: event.imageUrl ? urls.get(event.imageUrl) ?? event.imageUrl : null,
  }))
}

export async function listEvents(userId: string, includePast = false) {
  const events = await eventListCache.getOrLoad(includePast ? 'all' : 'upcoming', async () => {
    const now = new Date()
    const include = { _count: { select: { registrations: true as const } } }
    const upcoming = await prisma.event.findMany({
      where: { status: 'UPCOMING', startsAt: { gte: now } }, include,
      orderBy: [{ startsAt: 'asc' }, { id: 'asc' }], take: 50,
    })
    const past = includePast ? await prisma.event.findMany({
      where: { status: 'UPCOMING', startsAt: { lt: now } }, include,
      orderBy: { startsAt: 'desc' }, take: 50,
    }) : []
    return resolveEventImages([...upcoming, ...past].map((event) => serializeEvent(event)))
  })
  if (!events.length) return []
  const registrations = await prisma.eventRegistration.findMany({
    where: { userId, eventId: { in: events.map((event) => event.id) } },
    select: { eventId: true },
  })
  const registeredIds = new Set(registrations.map((registration) => registration.eventId))
  return events.map((event) => ({ ...event, registeredByMe: registeredIds.has(event.id) }))
}

export async function createEvent(userId: string, input: CreateEventInput, imageUrl: string | null = null) {
  const { flyerData: _flyerData, ...eventInput } = input
  const event = await prisma.event.create({
    data: {
      title: eventInput.title,
      description: eventInput.description,
      imageUrl,
      startsAt: eventInput.startsAt,
      maxAttendees: eventInput.maxAttendees ?? null,
      isPaid: eventInput.isPaid,
      priceKz: eventInput.isPaid ? eventInput.priceKz ?? null : null,
      paymentExpress: eventInput.isPaid ? eventInput.paymentExpress || null : null,
      paymentIban: eventInput.isPaid ? eventInput.paymentIban || null : null,
      location: eventInput.location || null,
      meetingUrl: eventInput.meetingUrl || null,
      category: eventInput.category,
      status: eventInput.status,
    },
    include: eventInclude(userId),
  })
  eventListCache.clear()
  return (await resolveEventImages([serializeEvent(event, event.registrations.length > 0)]))[0]
}

export async function attachEventFlyer(userId: string, eventId: string, flyerUrl: string) {
  const event = await prisma.event.update({
    where: { id: eventId },
    data: { imageUrl: flyerUrl },
    include: eventInclude(userId),
  })
  eventListCache.clear()
  return serializeEvent(event, event.registrations.length > 0)
}

export async function updateEvent(userId: string, eventId: string, input: CreateEventInput, imageUrl?: string | null) {
  const { event, previousImage } = await prisma.$transaction(async (tx) => {
    const previous = await tx.event.findUnique({ where: { id: eventId }, select: { imageUrl: true } })
    if (!previous) throw new AppError(404, 'EVENT_NOT_FOUND', 'Actividade não encontrada.')
    const updated = await tx.event.update({
      where: { id: eventId },
      data: {
        title: input.title, description: input.description, startsAt: input.startsAt,
        category: input.category, location: input.location || null, meetingUrl: input.meetingUrl || null,
        maxAttendees: input.maxAttendees ?? null, isPaid: input.isPaid,
        priceKz: input.isPaid ? input.priceKz ?? null : null,
        paymentExpress: input.isPaid ? input.paymentExpress || null : null,
        paymentIban: input.isPaid ? input.paymentIban || null : null,
        ...(imageUrl !== undefined ? { imageUrl } : {}),
      },
      include: eventInclude(userId),
    })
    return { event: serializeEvent(updated, updated.registrations.length > 0), previousImage: previous.imageUrl }
  })
  eventListCache.clear()
  const cleaned = imageUrl !== undefined && previousImage !== imageUrl
    ? await deleteManagedStorageMedia(previousImage, 'events/') : true
  return { event: (await resolveEventImages([event]))[0], ...(cleaned ? {} : { warning: 'A actividade foi actualizada, mas o flyer anterior não pôde ser removido do Storage.' }) }
}

export async function deleteEvent(eventId: string) {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { imageUrl: true } })
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Actividade não encontrada.')
  await prisma.event.delete({ where: { id: eventId } })
  eventListCache.clear()
  const cleaned = await deleteManagedStorageMedia(event.imageUrl, 'events/')
  return { eventId, ...(cleaned ? {} : { warning: 'A actividade foi eliminada, mas o flyer não pôde ser removido do Storage.' }) }
}

export async function setEventRegistration(userId: string, eventId: string, input: {
  registered: boolean; fullName?: string; email?: string; phone?: string; notes?: string
}) {
  const { registered, fullName, email, phone, notes } = input
  try {
    const result = await prisma.$transaction(async (tx) => {
      const event = await tx.event.findUnique({ where: { id: eventId }, select: { id: true, status: true, startsAt: true, maxAttendees: true } })
      if (!event || event.status !== 'UPCOMING' || event.startsAt < new Date()) {
        throw new AppError(404, 'EVENT_NOT_AVAILABLE', 'Este evento já não está disponível para inscrição.')
      }
      if (registered) {
        const existing = await tx.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId } }, select: { id: true } })
        const count = await tx.eventRegistration.count({ where: { eventId } })
        if (!existing && event.maxAttendees !== null && count >= event.maxAttendees) {
          throw new AppError(409, 'EVENT_FULL', 'Este evento já atingiu o limite de participantes.')
        }
        const details = { fullName, email, phone: phone || null, notes: notes || null }
        await tx.eventRegistration.upsert({ where: { eventId_userId: { eventId, userId } }, create: { eventId, userId, ...details }, update: details })
      } else {
        await tx.eventRegistration.deleteMany({ where: { eventId, userId } })
      }
      const [registrationsCount, registration] = await Promise.all([
        tx.eventRegistration.count({ where: { eventId } }),
        tx.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId } }, select: { id: true } }),
      ])
      return { eventId, registrationsCount, registeredByMe: Boolean(registration) }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    eventListCache.clear()
    return result
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
      throw new AppError(409, 'EVENT_CAPACITY_CONFLICT', 'A última vaga foi ocupada. Actualiza a lista de eventos.')
    }
    throw error
  }
}
