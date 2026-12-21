import { invalidateAfterWrite } from '../../lib/memory-cache.js'
import { randomUUID } from 'node:crypto'
import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { createNotification } from '../notifications/notification.service.js'
import { projectInclude, resolveProjectCovers, serializeProject } from './project.service.js'
import type { CreateProjectInput } from './project.schemas.js'
import { deleteManagedStorageMedia } from '../../lib/storage-media.js'

async function ownedProject(tx: Prisma.TransactionClient, userId: string, projectId: string) {
  const project = await tx.project.findUnique({ where: { id: projectId } })
  if (!project) throw new AppError(404, 'PROJECT_NOT_FOUND', 'Projecto não encontrado.')
  if (project.ownerId !== userId) throw new AppError(403, 'PROJECT_OWNER_REQUIRED', 'Só o criador pode gerir este projecto.')
  return project
}

async function writeUpdateProject(userId: string, projectId: string, input: CreateProjectInput, coverUrl?: string | null) {
  const { updated, previousCover } = await prisma.$transaction(async (tx) => {
    const previous = await ownedProject(tx, userId, projectId)
    const accepted = await tx.collaborationRequest.count({ where: { projectId, status: 'ACCEPTED' } })
    if (input.collaboratorsWanted < accepted) throw new AppError(409, 'PROJECT_CAPACITY', 'O limite não pode ser inferior às colaborações aceites.')
    await tx.project.update({
      where: { id: projectId },
      data: {
        name: input.name, description: input.description, category: input.category, status: input.status,
        collaboratorsWanted: input.collaboratorsWanted, ...(coverUrl !== undefined ? { coverImageUrl: coverUrl } : {}),
      },
    })
    await tx.projectSkill.deleteMany({ where: { projectId } })
    const names = [...new Set(input.skills.map((name) => name.toLowerCase()))]
    const skills = await Promise.all(names.map((name) => tx.skill.upsert({ where: { name }, create: { name }, update: {} })))
    if (skills.length) await tx.projectSkill.createMany({ data: skills.map((skill) => ({ projectId, skillId: skill.id })) })
    const project = await tx.project.findUniqueOrThrow({ where: { id: projectId }, include: projectInclude(userId) })
    return { updated: serializeProject(project), previousCover: previous.coverImageUrl }
  })
  const cleaned = coverUrl !== undefined && previousCover !== coverUrl
    ? await deleteManagedStorageMedia(previousCover, `projects/${userId}/`) : true
  return { project: (await resolveProjectCovers([updated]))[0], ...(cleaned ? {} : { warning: 'A capa anterior não pôde ser removida do Storage.' }) }
}

async function writeDeleteProject(userId: string, projectId: string) {
  const previous = await prisma.$transaction(async (tx) => {
    const project = await ownedProject(tx, userId, projectId)
    await tx.project.delete({ where: { id: projectId } })
    return project
  })
  const cleaned = await deleteManagedStorageMedia(previous.coverImageUrl, `projects/${userId}/`)
  return { projectId, ...(cleaned ? {} : { warning: 'O projecto foi eliminado, mas a capa não pôde ser removida do Storage.' }) }
}

export async function inviteToProject(userId: string, projectId: string, username: string) {
  return prisma.$transaction(async (tx) => {
    const project = await ownedProject(tx, userId, projectId)
    if (!['IDEA', 'IN_PROGRESS'].includes(project.status) || project.collaboratorsWanted < 1) {
      throw new AppError(409, 'PROJECT_NOT_OPEN', 'Define vagas num projecto activo antes de convidar.')
    }
    const member = await tx.user.findUnique({ where: { username }, select: { id: true, isActive: true } })
    if (!member?.isActive || member.id === userId) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Membro não encontrado.')
    const existing = await tx.collaborationRequest.findUnique({ where: { projectId_applicantId: { projectId, applicantId: member.id } } })
    if (existing) throw new AppError(409, 'APPLICATION_EXISTS', 'Este membro já tem uma candidatura ao projecto.')
    const rows = await tx.$queryRaw<{ id: string }[]>`
      INSERT INTO "ProjectInvitation" ("id", "projectId", "userId")
      VALUES (${randomUUID()}::uuid, ${projectId}::uuid, ${member.id}::uuid)
      ON CONFLICT ("projectId", "userId") DO NOTHING RETURNING "id"
    `
    if (!rows.length) throw new AppError(409, 'INVITATION_EXISTS', 'Já existe um convite para este membro.')
    await createNotification(tx, { userId: member.id, title: 'Convite para projecto', body: `Foste convidado para “${project.name}”. Consulta a área de Projectos.` })
    return { id: rows[0].id }
  })
}

export async function listProjectInvitations(userId: string) {
  return prisma.$queryRaw<{ id: string; projectId: string; projectName: string; createdAt: Date }[]>`
    SELECT i."id", i."projectId", p."name" AS "projectName", i."createdAt"
    FROM "ProjectInvitation" i JOIN "Project" p ON p."id" = i."projectId"
    WHERE i."userId" = ${userId}::uuid AND i."status" = 'PENDING'
    ORDER BY i."createdAt" DESC
  `
}

async function writeRespondToInvitation(userId: string, invitationId: string, accept: boolean) {
  return prisma.$transaction(async (tx) => {
    const [invitation] = await tx.$queryRaw<{ projectId: string }[]>`
      SELECT "projectId" FROM "ProjectInvitation"
      WHERE "id" = ${invitationId}::uuid AND "userId" = ${userId}::uuid AND "status" = 'PENDING'
    `
    if (!invitation) throw new AppError(404, 'INVITATION_NOT_FOUND', 'Convite não encontrado.')
    const project = await tx.project.findUniqueOrThrow({ where: { id: invitation.projectId } })
    if (accept) {
      const count = await tx.collaborationRequest.count({ where: { projectId: project.id, status: 'ACCEPTED' } })
      if (!['IDEA', 'IN_PROGRESS'].includes(project.status) || count >= project.collaboratorsWanted) {
        throw new AppError(409, 'PROJECT_NOT_OPEN', 'Este projecto já não tem vagas disponíveis.')
      }
      const existing = await tx.collaborationRequest.findUnique({ where: { projectId_applicantId: { projectId: project.id, applicantId: userId } } })
      if (existing?.status === 'ACCEPTED') throw new AppError(409, 'APPLICATION_EXISTS', 'Já colaboras neste projecto.')
      await tx.collaborationRequest.upsert({
        where: { projectId_applicantId: { projectId: project.id, applicantId: userId } },
        create: { projectId: project.id, applicantId: userId, message: 'Convite aceite pelo membro.', status: 'ACCEPTED' },
        update: { status: 'ACCEPTED' },
      })
    }
    await tx.$executeRaw`UPDATE "ProjectInvitation" SET "status" = ${accept ? 'ACCEPTED' : 'REJECTED'} WHERE "id" = ${invitationId}::uuid`
    await createNotification(tx, { userId: project.ownerId, title: accept ? 'Convite aceite' : 'Convite recusado', body: `Um membro respondeu ao convite para “${project.name}”.` })
    return { invitationId, accepted: accept }
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
}

export const updateProject = invalidateAfterWrite(writeUpdateProject, "projects", "profiles", "admin")
export const deleteProject = invalidateAfterWrite(writeDeleteProject, "projects", "profiles", "admin")
export const respondToInvitation = invalidateAfterWrite(writeRespondToInvitation, "projects", "profiles", "admin")
