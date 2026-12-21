import { cachedRead, invalidateAfterWrite } from '../../lib/memory-cache.js'
import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { createNotification } from '../notifications/notification.service.js'
import type { CreateProjectInput } from './project.schemas.js'
import { resolveStorageMedia } from '../../lib/storage-media.js'

export const projectInclude = (userId: string) => ({
  owner: { select: { username: true, profile: { select: { fullName: true, photoUrl: true } } } },
  skills: { include: { skill: { select: { name: true } } }, orderBy: { skill: { name: 'asc' as const } } },
  _count: { select: { collaborationRequests: true } },
  collaborationRequests: { where: { applicantId: userId }, select: { id: true, status: true }, take: 1 },
}) satisfies Prisma.ProjectInclude

export function serializeProject(project: Prisma.ProjectGetPayload<{ include: ReturnType<typeof projectInclude> }>) {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    coverImageUrl: project.coverImageUrl,
    category: project.category,
    status: project.status,
    collaboratorsWanted: project.collaboratorsWanted,
    createdAt: project.createdAt.toISOString(),
    owner: {
      username: project.owner.username,
      fullName: project.owner.profile?.fullName ?? project.owner.username,
      photoUrl: project.owner.profile?.photoUrl ?? null,
    },
    skills: project.skills.map(({ skill }) => skill.name),
    collaborationRequestsCount: project._count.collaborationRequests,
    requestedByMe: project.collaborationRequests.length > 0,
    myRequestStatus: project.collaborationRequests[0]?.status ?? null,
    myRequestId: project.collaborationRequests[0]?.id ?? null,
  }
}

export async function resolveProjectCovers(projects: ReturnType<typeof serializeProject>[]) {
  const urls = await resolveStorageMedia(projects.map((project) => project.coverImageUrl))
  return projects.map((project) => ({
    ...project,
    coverImageUrl: project.coverImageUrl ? urls.get(project.coverImageUrl) ?? project.coverImageUrl : null,
  }))
}

async function loadListProjects(userId: string) {
  const projects = await prisma.project.findMany({
    where: { owner: { isActive: true } },
    include: projectInclude(userId),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
  })
  return resolveProjectCovers(projects.map(serializeProject))
}

async function writeCreateProject(userId: string, input: CreateProjectInput, coverImageUrl: string | null = null) {
  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.project.create({
      data: {
        ownerId: userId,
        name: input.name,
        description: input.description,
        coverImageUrl,
        category: input.category,
        status: input.status,
        collaboratorsWanted: input.collaboratorsWanted,
      },
    })
    const skillRecords = await Promise.all(input.skills.map((name) => tx.skill.upsert({
      where: { name: name.toLowerCase() },
      create: { name: name.toLowerCase() },
      update: {},
    })))
    if (skillRecords.length) {
      await tx.projectSkill.createMany({ data: skillRecords.map((skill) => ({ projectId: created.id, skillId: skill.id })) })
    }
    return tx.project.findUniqueOrThrow({ where: { id: created.id }, include: projectInclude(userId) })
  })
  return (await resolveProjectCovers([serializeProject(project)]))[0]
}

function collaborationRequestDetails() {
  return {
    applicant: { select: { username: true, profile: { select: { fullName: true, photoUrl: true, professionalArea: true } } } },
  }
}

async function writeApplyToProject(userId: string, projectId: string, message: string) {
  try {
    return await prisma.$transaction(async (tx) => {
      const project = await tx.project.findUnique({ where: { id: projectId }, select: { ownerId: true, name: true, status: true, collaboratorsWanted: true } })
      if (!project) throw new AppError(404, 'PROJECT_NOT_FOUND', 'Este projecto não foi encontrado.')
      if (project.ownerId === userId) throw new AppError(400, 'PROJECT_OWNER_CANNOT_APPLY', 'Não podes candidatar-te ao teu próprio projecto.')
      if (project.status !== 'IDEA' && project.status !== 'IN_PROGRESS') throw new AppError(409, 'PROJECT_NOT_OPEN', 'Este projecto não está a aceitar candidaturas.')
      if (project.collaboratorsWanted < 1) throw new AppError(409, 'NO_COLLABORATION_VACANCIES', 'Este projecto não tem vagas para colaboradores.')
      const activeRequests = await tx.collaborationRequest.count({
        where: { projectId, status: { in: ['PENDING', 'ACCEPTED'] } },
      })
      if (activeRequests >= project.collaboratorsWanted) throw new AppError(409, 'PROJECT_APPLICATIONS_FULL', 'Todas as vagas deste projecto já têm candidaturas activas.')
      const request = await tx.collaborationRequest.create({ data: { projectId, applicantId: userId, message }, include: collaborationRequestDetails() })
      await createNotification(tx, {
        userId: project.ownerId,
        title: 'Nova candidatura a projecto',
        body: `${request.applicant.profile?.fullName ?? request.applicant.username} candidatou-se a “${project.name}”.`,
      })
      return serializeCollaborationRequest(request)
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'APPLICATION_ALREADY_EXISTS', 'Já enviaste uma candidatura para este projecto.')
    }
    throw error
  }
}

function serializeCollaborationRequest(request: {
  id: string; projectId: string; message: string; status: 'PENDING' | 'ACCEPTED' | 'REJECTED'; createdAt: Date
  applicant: { username: string; profile: { fullName: string; photoUrl: string | null; professionalArea: string | null } | null }
}) {
  return {
    id: request.id,
    projectId: request.projectId,
    message: request.message,
    status: request.status,
    createdAt: request.createdAt.toISOString(),
    applicant: {
      username: request.applicant.username,
      fullName: request.applicant.profile?.fullName ?? request.applicant.username,
      photoUrl: request.applicant.profile?.photoUrl ?? null,
      professionalArea: request.applicant.profile?.professionalArea ?? null,
    },
  }
}

export async function listProjectApplications(userId: string, projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { ownerId: true } })
  if (!project) throw new AppError(404, 'PROJECT_NOT_FOUND', 'Este projecto não foi encontrado.')
  if (project.ownerId !== userId) throw new AppError(403, 'PROJECT_OWNER_REQUIRED', 'Só o responsável pode ver as candidaturas deste projecto.')
  const requests = await prisma.collaborationRequest.findMany({
    where: { projectId }, include: collaborationRequestDetails(), orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })
  return requests.map(serializeCollaborationRequest)
}

async function writeReviewProjectApplication(userId: string, projectId: string, requestId: string, status: 'ACCEPTED' | 'REJECTED') {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id: projectId }, select: { ownerId: true, name: true, collaboratorsWanted: true } })
    if (!project) throw new AppError(404, 'PROJECT_NOT_FOUND', 'Este projecto não foi encontrado.')
    if (project.ownerId !== userId) throw new AppError(403, 'PROJECT_OWNER_REQUIRED', 'Só o responsável pode gerir as candidaturas deste projecto.')
    const request = await tx.collaborationRequest.findFirst({ where: { id: requestId, projectId, status: 'PENDING' }, include: collaborationRequestDetails() })
    if (!request) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Esta candidatura já não está pendente.')
    if (status === 'ACCEPTED') {
      const acceptedCount = await tx.collaborationRequest.count({ where: { projectId, status: 'ACCEPTED' } })
      if (acceptedCount >= project.collaboratorsWanted) throw new AppError(409, 'PROJECT_VACANCIES_FULL', 'Este projecto já não tem vagas disponíveis.')
    }
    const updated = await tx.collaborationRequest.update({ where: { id: requestId }, data: { status }, include: collaborationRequestDetails() })
    await createNotification(tx, {
      userId: request.applicantId,
      title: status === 'ACCEPTED' ? 'Candidatura aceite' : 'Candidatura actualizada',
      body: status === 'ACCEPTED' ? `A tua candidatura a “${project.name}” foi aceite.` : `A tua candidatura a “${project.name}” foi rejeitada.`,
    })
    return serializeCollaborationRequest(updated)
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}

async function writeCancelProjectApplication(userId: string, projectId: string, requestId: string) {
  const request = await prisma.collaborationRequest.findFirst({ where: { id: requestId, projectId, applicantId: userId, status: 'PENDING' } })
  if (!request) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Não encontrámos uma candidatura pendente tua para este projecto.')
  await prisma.collaborationRequest.delete({ where: { id: request.id } })
  return { projectId, requestId }
}

export const listProjects = cachedRead(loadListProjects, 10000, 300, "projects")
export const createProject = invalidateAfterWrite(writeCreateProject, "projects", "profiles", "admin")
export const applyToProject = invalidateAfterWrite(writeApplyToProject, "projects", "profiles", "admin")
export const reviewProjectApplication = invalidateAfterWrite(writeReviewProjectApplication, "projects", "profiles", "admin")
export const cancelProjectApplication = invalidateAfterWrite(writeCancelProjectApplication, "projects", "profiles", "admin")
