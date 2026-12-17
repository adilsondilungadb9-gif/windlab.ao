import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import type { CreateEventInput } from './event.schemas.js'

const eventInclude = (userId: string) => ({
  _count: { select: { registrations: true } },
  registrations: { where: { userId }, select: { id: true }, take: 1 },
}) satisfies Prisma.EventInclude

function serializeEvent(event: Prisma.EventGetPayload<{ include: ReturnType<typeof eventInclude> }>) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    startsAt: event.startsAt.toISOString(),
    location: event.location,
    meetingUrl: event.meetingUrl,
    category: event.category,
    status: event.status,
    registrationsCount: event._count.registrations,
    registeredByMe: event.registrations.length > 0,
  }
}

export async function listEvents(userId: string) {
  const events = await prisma.event.findMany({
    where: { status: 'UPCOMING', startsAt: { gte: new Date() } },
    include: eventInclude(userId),
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    take: 50,
  })
  return events.map(serializeEvent)
}

export async function createEvent(input: CreateEventInput) {
  const event = await prisma.event.create({
    data: {
      title: input.title,
      description: input.description,
      startsAt: input.startsAt,
      location: input.location || null,
      meetingUrl: input.meetingUrl || null,
      category: input.category,
      status: input.status,
    },
    include: eventInclude(''),
  })
  return serializeEvent(event)
}

export async function setEventRegistration(userId: string, eventId: string, registered: boolean) {
  const event = await prisma.event.findUnique({ where: { id: eventId }, select: { id: true, status: true, startsAt: true } })
  if (!event || event.status !== 'UPCOMING' || event.startsAt < new Date()) {
    throw new AppError(404, 'EVENT_NOT_AVAILABLE', 'Este evento já não está disponível para inscrição.')
  }
  if (registered) {
    await prisma.eventRegistration.upsert({
      where: { eventId_userId: { eventId, userId } },
      create: { eventId, userId },
      update: {},
    })
  } else {
    await prisma.eventRegistration.deleteMany({ where: { eventId, userId } })
  }
  const [registrationsCount, registration] = await Promise.all([
    prisma.eventRegistration.count({ where: { eventId } }),
    prisma.eventRegistration.findUnique({ where: { eventId_userId: { eventId, userId } }, select: { id: true } }),
  ])
  return { eventId, registrationsCount, registeredByMe: Boolean(registration) }
}
