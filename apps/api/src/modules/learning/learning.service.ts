import { randomUUID } from 'node:crypto'
import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { invalidateReadCaches } from '../../lib/memory-cache.js'
import { resolveStorageMedia } from '../../lib/storage-media.js'
import type { createLearningResourceSchema, createTrackSchema, enrollTrackSchema, submitLearningProjectSchema } from './learning.schemas.js'
import type { z } from 'zod'

const levels = [
  { number: 1, title: 'Iniciante', minXp: 0 },
  { number: 2, title: 'Explorador', minXp: 100 },
  { number: 3, title: 'Aprendiz', minXp: 250 },
  { number: 4, title: 'Praticante', minXp: 450 },
  { number: 5, title: 'Construtor', minXp: 700 },
  { number: 6, title: 'Colaborador', minXp: 1000 },
  { number: 7, title: 'Referência', minXp: 1400 },
]

export function learningLevel(totalXp: number) {
  const currentIndex = levels.reduce((found, level, index) => totalXp >= level.minXp ? index : found, 0)
  const current = levels[currentIndex]
  const next = levels[currentIndex + 1] ?? null
  const progress = next
    ? Math.min(100, Math.round(((totalXp - current.minXp) / (next.minXp - current.minXp)) * 100))
    : 100
  return { ...current, totalXp, nextLevel: next, progress }
}

export async function getLearningHome(userId: string, includeDrafts: boolean) {
  const [tracks, xp, recentXp, resources] = await Promise.all([
    prisma.learningTrack.findMany({
      where: includeDrafts ? undefined : { OR: [{ isPublished: true }, { enrollments: { some: { userId } } }] },
      orderBy: [{ isPublished: 'desc' }, { createdAt: 'asc' }],
      include: {
        steps: { orderBy: { position: 'asc' } },
        enrollments: { where: { userId }, include: { progress: true, studies: true, submissions: true } },
        _count: { select: { enrollments: true } },
      },
    }),
    prisma.xpEntry.aggregate({ where: { userId }, _sum: { points: true } }),
    prisma.xpEntry.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, action: true, points: true, createdAt: true },
    }),
    prisma.learningResource.findMany({
      where: includeDrafts ? undefined : { isPublished: true },
      orderBy: [{ isPublished: 'desc' }, { createdAt: 'desc' }],
      take: 20,
    }),
  ])

  const enrolledCategories = [...new Set(tracks.filter((track) => track.enrollments.length > 0).map((track) => track.category))]
  const upcomingEvents = await prisma.event.findMany({
    where: {
      status: 'UPCOMING',
      startsAt: { gte: new Date() },
      ...(enrolledCategories.length ? { OR: enrolledCategories.map((category) => ({ category: { contains: category, mode: 'insensitive' as const } })) } : {}),
    },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    take: 6,
    select: { id: true, title: true, description: true, category: true, startsAt: true, imageUrl: true, location: true, meetingUrl: true },
  })
  const eventImages = await resolveStorageMedia(upcomingEvents.map((event) => event.imageUrl))
  const resourceImages = await resolveStorageMedia(resources.map((resource) => resource.coverImageUrl))

  return {
    level: learningLevel(xp._sum.points ?? 0),
    recentXp,
    resources: resources.map((resource) => ({
      ...resource,
      coverImageUrl: resource.coverImageUrl ? resourceImages.get(resource.coverImageUrl) ?? resource.coverImageUrl : null,
    })),
    suggestedEvents: upcomingEvents.map((event) => ({
      ...event,
      startsAt: event.startsAt.toISOString(),
      imageUrl: event.imageUrl ? eventImages.get(event.imageUrl) ?? event.imageUrl : null,
    })),
    tracks: tracks.map(({ enrollments, _count, ...track }) => {
      const enrollment = enrollments[0] ?? null
      return {
        ...track,
        enrolledCount: _count.enrollments,
        enrollment: enrollment ? {
          id: enrollment.id,
          currentLevel: enrollment.currentLevel,
          weeklyHours: enrollment.weeklyHours,
          goal: enrollment.goal,
          startedAt: enrollment.startedAt,
          completedAt: enrollment.completedAt,
          progress: enrollment.progress,
          studies: enrollment.studies,
          submissions: enrollment.submissions,
        } : null,
      }
    }),
  }
}

export async function createLearningResource(userId: string, input: z.infer<typeof createLearningResourceSchema>, coverImageUrl: string | null = null) {
  const { coverData: _coverData, ...resourceInput } = input
  const resource = await prisma.learningResource.create({
    data: {
      title: resourceInput.title,
      author: resourceInput.author || null,
      description: resourceInput.description,
      category: resourceInput.category,
      level: resourceInput.level ?? null,
      url: resourceInput.url,
      coverImageUrl,
      isPublished: true,
      createdById: userId,
    },
  })
  invalidateReadCaches('profiles')
  return resource
}

export async function setLearningResourcePublished(resourceId: string, isPublished: boolean) {
  const resource = await prisma.learningResource.findUnique({ where: { id: resourceId }, select: { id: true } })
  if (!resource) throw new AppError(404, 'LEARNING_RESOURCE_NOT_FOUND', 'O material não foi encontrado.')
  return prisma.learningResource.update({ where: { id: resourceId }, data: { isPublished } })
}

export async function createLearningTrack(userId: string, input: z.infer<typeof createTrackSchema>) {
  const slug = `${input.title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100)}-${randomUUID().slice(0, 8)}`
  return prisma.learningTrack.create({
    data: {
      slug,
      title: input.title,
      description: input.description,
      category: input.category,
      level: input.level,
      durationWeeks: input.durationWeeks,
      createdById: userId,
      steps: { create: input.steps.map((step, index) => ({ ...step, resourceUrl: step.resourceUrl || null, position: index + 1 })) },
    },
    include: { steps: { orderBy: { position: 'asc' } } },
  })
}

export async function setLearningTrackPublished(trackId: string, isPublished: boolean) {
  const track = await prisma.learningTrack.findUnique({ where: { id: trackId }, select: { id: true } })
  if (!track) throw new AppError(404, 'LEARNING_TRACK_NOT_FOUND', 'A trilha não foi encontrada.')
  return prisma.learningTrack.update({ where: { id: trackId }, data: { isPublished } })
}

export async function enrollInTrack(userId: string, trackId: string, input: z.infer<typeof enrollTrackSchema>) {
  const track = await prisma.learningTrack.findUnique({ where: { id: trackId }, select: { id: true, isPublished: true } })
  if (!track || !track.isPublished) throw new AppError(404, 'LEARNING_TRACK_NOT_FOUND', 'Esta trilha não está disponível.')
  const enrollment = await prisma.learningEnrollment.upsert({
    where: { userId_trackId: { userId, trackId } },
    create: { userId, trackId, ...input, goal: input.goal || null },
    update: {},
    select: { id: true, startedAt: true, completedAt: true },
  })
  invalidateReadCaches('profiles')
  return enrollment
}

async function awardXp(tx: Prisma.TransactionClient, userId: string, action: 'STEP_COMPLETED' | 'PROJECT_SUBMITTED', sourceId: string, points: number) {
  await tx.xpEntry.createMany({ data: [{ userId, action, sourceId, points }], skipDuplicates: true })
}

async function completeStepWithinTransaction(tx: Prisma.TransactionClient, enrollmentId: string, trackId: string, stepId: string, userId: string) {
  await tx.learningStepStudy.upsert({
    where: { enrollmentId_stepId: { enrollmentId, stepId } },
    create: { enrollmentId, stepId },
    update: {},
  })
  await tx.learningProgress.upsert({
    where: { enrollmentId_stepId: { enrollmentId, stepId } },
    create: { enrollmentId, stepId },
    update: {},
  })
  await awardXp(tx, userId, 'STEP_COMPLETED', stepId, 10)
  const [completedSteps, totalSteps] = await Promise.all([
    tx.learningProgress.count({ where: { enrollmentId } }),
    tx.learningStep.count({ where: { trackId } }),
  ])
  if (totalSteps > 0 && completedSteps >= totalSteps) {
    await tx.learningEnrollment.update({ where: { id: enrollmentId }, data: { completedAt: new Date() } })
  }
}

export async function markLearningStepStudied(userId: string, stepId: string, studied: boolean) {
  const step = await prisma.learningStep.findUnique({ where: { id: stepId }, select: { id: true, trackId: true } })
  if (!step) throw new AppError(404, 'LEARNING_STEP_NOT_FOUND', 'A etapa não foi encontrada.')
  const enrollment = await prisma.learningEnrollment.findUnique({ where: { userId_trackId: { userId, trackId: step.trackId } }, select: { id: true } })
  if (!enrollment) throw new AppError(409, 'LEARNING_ENROLLMENT_REQUIRED', 'Inscreve-te na trilha para guardar o teu progresso.')
  if (studied) {
    await prisma.learningStepStudy.upsert({
      where: { enrollmentId_stepId: { enrollmentId: enrollment.id, stepId } },
      create: { enrollmentId: enrollment.id, stepId },
      update: {},
    })
  } else {
    await prisma.learningStepStudy.deleteMany({ where: { enrollmentId: enrollment.id, stepId } })
  }
  return { stepId, studied }
}

async function requirePreviousStepsCompleted(tx: Prisma.TransactionClient, enrollmentId: string, trackId: string, position: number) {
  const previous = await tx.learningStep.findMany({ where: { trackId, position: { lt: position } }, select: { id: true } })
  if (previous.length === 0) return
  const completed = await tx.learningProgress.count({ where: { enrollmentId, stepId: { in: previous.map((step) => step.id) } } })
  if (completed < previous.length) throw new AppError(409, 'PREVIOUS_LEARNING_STEP_REQUIRED', 'Conclui primeiro a etapa anterior para avançar.')
}

export async function completeLearningStep(userId: string, stepId: string) {
  const result = await prisma.$transaction(async (tx) => {
    const step = await tx.learningStep.findUnique({ where: { id: stepId }, include: { track: { select: { isPublished: true } } } })
    if (!step) throw new AppError(404, 'LEARNING_STEP_NOT_FOUND', 'A etapa não foi encontrada.')
    const enrollment = await tx.learningEnrollment.findUnique({ where: { userId_trackId: { userId, trackId: step.trackId } } })
    if (!enrollment) {
      if (!step.track.isPublished) throw new AppError(404, 'LEARNING_TRACK_NOT_FOUND', 'Esta trilha não está disponível.')
      throw new AppError(409, 'LEARNING_ENROLLMENT_REQUIRED', 'Inscreve-te na trilha antes de concluir etapas.')
    }
    await requirePreviousStepsCompleted(tx, enrollment.id, step.trackId, step.position)
    if (step.projectRequired) {
      const submission = await tx.learningSubmission.findUnique({ where: { enrollmentId_stepId: { enrollmentId: enrollment.id, stepId } }, select: { id: true } })
      if (!submission) throw new AppError(409, 'PROJECT_SUBMISSION_REQUIRED', 'Entrega o projeto desta etapa antes de a concluir.')
    }
    await completeStepWithinTransaction(tx, enrollment.id, step.trackId, stepId, userId)
    return { completed: true }
  })
  invalidateReadCaches('profiles')
  return result
}

export async function submitLearningProject(userId: string, stepId: string, input: z.infer<typeof submitLearningProjectSchema>) {
  const result = await prisma.$transaction(async (tx) => {
    const step = await tx.learningStep.findUnique({ where: { id: stepId }, include: { track: { select: { id: true, title: true, isPublished: true } } } })
    if (!step) throw new AppError(404, 'LEARNING_STEP_NOT_FOUND', 'A etapa não foi encontrada.')
    const enrollment = await tx.learningEnrollment.findUnique({ where: { userId_trackId: { userId, trackId: step.trackId } } })
    if (!enrollment) {
      if (!step.track.isPublished) throw new AppError(404, 'LEARNING_TRACK_NOT_FOUND', 'Esta trilha não está disponível.')
      throw new AppError(409, 'LEARNING_ENROLLMENT_REQUIRED', 'Inscreve-te na trilha antes de entregar um projeto.')
    }
    await requirePreviousStepsCompleted(tx, enrollment.id, step.trackId, step.position)

    const existing = await tx.learningSubmission.findUnique({ where: { enrollmentId_stepId: { enrollmentId: enrollment.id, stepId } } })
    const postContent = `${input.description}\n\nTrilha: ${step.track.title} · ${step.title}${input.projectUrl ? `\nProjecto: ${input.projectUrl}` : ''}`
    let postId = existing?.postId ?? null
    if (input.publishToFeed) {
      if (postId) {
        await tx.post.update({ where: { id: postId }, data: { content: postContent } })
      } else {
        const post = await tx.post.create({ data: { authorId: userId, category: 'PROJECT', content: postContent } })
        postId = post.id
      }
    }

    const submission = await tx.learningSubmission.upsert({
      where: { enrollmentId_stepId: { enrollmentId: enrollment.id, stepId } },
      create: { enrollmentId: enrollment.id, stepId, title: input.title, description: input.description, projectUrl: input.projectUrl || null, postId },
      update: { title: input.title, description: input.description, projectUrl: input.projectUrl || null, postId },
    })
    await awardXp(tx, userId, 'PROJECT_SUBMITTED', submission.id, 40)
    if (step.projectRequired) await completeStepWithinTransaction(tx, enrollment.id, step.trackId, stepId, userId)
    return { submission: { ...submission, postId } }
  })
  invalidateReadCaches('profiles')
  return result
}

export async function listLearningPeers(userId: string, trackId: string) {
  const enrollment = await prisma.learningEnrollment.findUnique({ where: { userId_trackId: { userId, trackId } }, include: { progress: true } })
  if (!enrollment) throw new AppError(409, 'LEARNING_ENROLLMENT_REQUIRED', 'Inscreve-te na trilha para encontrar colegas de estudo.')
  const candidates = await prisma.learningEnrollment.findMany({
    where: { trackId, userId: { not: userId }, user: { isActive: true } },
    take: 60,
    orderBy: { startedAt: 'desc' },
    include: { progress: true, user: { select: { id: true, username: true, profile: { select: { fullName: true, photoUrl: true, professionalArea: true } } } } },
  })
  const completedCount = enrollment.progress.length
  return candidates.map((candidate) => ({
    id: candidate.user.id,
    username: candidate.user.username,
    fullName: candidate.user.profile?.fullName ?? candidate.user.username,
    photoUrl: candidate.user.profile?.photoUrl ?? null,
    professionalArea: candidate.user.profile?.professionalArea ?? null,
    completedSteps: candidate.progress.length,
    difference: Math.abs(candidate.progress.length - completedCount),
  })).filter((peer) => peer.difference <= 1).sort((a, b) => a.difference - b.difference).slice(0, 6)
}
