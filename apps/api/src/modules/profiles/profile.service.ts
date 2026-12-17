import { Prisma, prisma } from '@windlab/database'
import type { MemberProfile } from '@windlab/shared'
import { AppError } from '../../lib/AppError.js'
import type { UpdateProfileInput } from './profile.schemas.js'

const profileInclude = {
  user: { select: { username: true, email: true, role: true, createdAt: true } },
  skills: { include: { skill: { select: { name: true } } }, orderBy: { skill: { name: 'asc' as const } } },
}

function toMemberProfile(profile: NonNullable<Awaited<ReturnType<typeof findProfileByUserId>>>): MemberProfile {
  return {
    id: profile.id,
    username: profile.user.username,
    email: profile.user.email,
    role: profile.user.role,
    memberSince: profile.user.createdAt.toISOString(),
    fullName: profile.fullName,
    bio: profile.bio,
    photoUrl: profile.photoUrl,
    professionalArea: profile.professionalArea,
    experienceLevel: profile.experienceLevel,
    location: profile.location,
    websiteUrl: profile.websiteUrl,
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
    skills: profile.skills.map(({ skill }) => skill.name),
  }
}

function findProfileByUserId(userId: string) {
  return prisma.profile.findUnique({ where: { userId }, include: profileInclude })
}

export async function getMyProfile(userId: string) {
  const profile = await findProfileByUserId(userId)
  if (!profile) throw new AppError(404, 'PROFILE_NOT_FOUND', 'O perfil deste membro não foi encontrado.')
  return toMemberProfile(profile)
}

export async function getPublicProfile(username: string) {
  const profile = await prisma.profile.findFirst({
    where: { user: { username: username.toLowerCase(), isActive: true } },
    include: profileInclude,
  })
  if (!profile) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Este perfil não foi encontrado.')
  const { email: _email, ...publicProfile } = toMemberProfile(profile)
  const userId = profile.userId
  const [postCount, commentCount, receivedReactions, projectCount, sentConnections, receivedConnections, posts, comments, projects] = await Promise.all([
    prisma.post.count({ where: { authorId: userId } }),
    prisma.comment.count({ where: { authorId: userId } }),
    prisma.reaction.count({ where: { post: { authorId: userId } } }),
    prisma.project.count({ where: { ownerId: userId } }),
    prisma.connection.count({ where: { senderId: userId, status: 'ACCEPTED' } }),
    prisma.connection.count({ where: { receiverId: userId, status: 'ACCEPTED' } }),
    prisma.post.findMany({ where: { authorId: userId }, select: { id: true, content: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.comment.findMany({ where: { authorId: userId }, select: { id: true, content: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.project.findMany({
      where: { ownerId: userId },
      select: {
        id: true, name: true, description: true, category: true, status: true, createdAt: true,
        skills: { select: { skill: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 12,
    }),
  ])
  const recentActivity = [
    ...posts.map((post) => ({ id: post.id, type: 'POST' as const, title: 'Publicou na comunidade', detail: post.content, createdAt: post.createdAt.toISOString() })),
    ...comments.map((comment) => ({ id: comment.id, type: 'COMMENT' as const, title: 'Participou numa conversa', detail: comment.content, createdAt: comment.createdAt.toISOString() })),
    ...projects.map((project) => ({ id: project.id, type: 'PROJECT' as const, title: `Criou o projecto ${project.name}`, detail: project.description, createdAt: project.createdAt.toISOString() })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map((activity) => ({
    ...activity,
    detail: activity.detail.length > 180 ? `${activity.detail.slice(0, 177).trimEnd()}...` : activity.detail,
  }))

  return {
    ...publicProfile,
    performance: {
      postCount,
      commentCount,
      receivedReactions,
      projectCount,
      connectionCount: sentConnections + receivedConnections,
      recentActivity,
      projects: projects.map((project) => ({
        id: project.id,
        name: project.name,
        description: project.description,
        category: project.category,
        status: project.status,
        skills: project.skills.map(({ skill }) => skill.name),
        createdAt: project.createdAt.toISOString(),
      })),
    },
  }
}

export async function listPublicProfiles(search = '') {
  const normalizedSearch = search.trim()
  const profiles = await prisma.profile.findMany({
    where: {
      user: { isActive: true },
      ...(normalizedSearch ? {
        OR: [
          { fullName: { contains: normalizedSearch, mode: 'insensitive' as const } },
          { professionalArea: { contains: normalizedSearch, mode: 'insensitive' as const } },
          { location: { contains: normalizedSearch, mode: 'insensitive' as const } },
          { user: { username: { contains: normalizedSearch, mode: 'insensitive' as const } } },
          { skills: { some: { skill: { name: { contains: normalizedSearch, mode: 'insensitive' as const } } } } },
        ],
      } : {}),
    },
    include: profileInclude,
    orderBy: [{ updatedAt: 'desc' }, { fullName: 'asc' }],
    take: 80,
  })
  return profiles.map((profile) => {
    const { email: _email, ...publicProfile } = toMemberProfile(profile)
    return publicProfile
  })
}

export async function updateMyProfile(userId: string, input: UpdateProfileInput) {
  const { username, skills, ...profileFields } = input

  try {
    const updated = await prisma.$transaction(async (tx) => {
      if (username !== undefined) {
        await tx.user.update({ where: { id: userId }, data: { username } })
      }

      const profile = await tx.profile.update({ where: { userId }, data: profileFields })
      if (skills !== undefined) {
        const skillRecords = await Promise.all(skills.map((name) => tx.skill.upsert({
          where: { name },
          create: { name },
          update: {},
        })))
        await tx.userSkill.deleteMany({ where: { profileId: profile.id } })
        if (skillRecords.length > 0) {
          await tx.userSkill.createMany({ data: skillRecords.map((skill) => ({ profileId: profile.id, skillId: skill.id })) })
        }
      }

      return findProfileByUserIdWithTransaction(tx, userId)
    })

    if (!updated) throw new AppError(404, 'PROFILE_NOT_FOUND', 'O perfil deste membro não foi encontrado.')
    return toMemberProfile(updated)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'USERNAME_ALREADY_EXISTS', 'Este nome de utilizador já está em uso.')
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new AppError(404, 'PROFILE_NOT_FOUND', 'O perfil deste membro não foi encontrado.')
    }
    throw error
  }
}

function findProfileByUserIdWithTransaction(tx: Prisma.TransactionClient, userId: string) {
  return tx.profile.findUnique({ where: { userId }, include: profileInclude })
}
