import { cachedRead, invalidateAfterWrite } from '../../lib/memory-cache.js'
import { Prisma, prisma } from '@windlab/database'
import type { MemberProfile } from '@windlab/shared'
import { AppError } from '../../lib/AppError.js'
import type { UpdateProfileInput } from './profile.schemas.js'
import { deleteProfilePhotoIfManaged } from './profile-storage.service.js'
import { resolveStorageMedia } from '../../lib/storage-media.js'
import { learningLevel } from '../learning/learning.service.js'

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
    contactEmail: profile.contactEmail,
    websiteUrl: profile.websiteUrl,
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
    instagramUrl: profile.instagramUrl,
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

async function loadGetPublicProfile(username: string) {
  const profile = await prisma.profile.findFirst({
    where: { user: { username: username.toLowerCase(), isActive: true } },
    include: profileInclude,
  })
  if (!profile) throw new AppError(404, 'PROFILE_NOT_FOUND', 'Este perfil não foi encontrado.')
  const { email: _email, ...publicProfile } = toMemberProfile(profile)
  const userId = profile.userId
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - 364)
  const [postCount, commentCount, receivedReactions, projectCount, sentConnections, receivedConnections, followerCount, followingCount, posts, comments, projects, contributionPosts, contributionComments, contributionProjects, xpAggregate, activeTracks, completedSteps, submittedProjects, contributionLearningSteps, contributionLearningProjects] = await Promise.all([
    prisma.post.count({ where: { authorId: userId } }),
    prisma.comment.count({ where: { authorId: userId } }),
    prisma.reaction.count({ where: { post: { authorId: userId } } }),
    prisma.project.count({ where: { ownerId: userId } }),
    prisma.connection.count({ where: { senderId: userId, status: 'ACCEPTED' } }),
    prisma.connection.count({ where: { receiverId: userId, status: 'ACCEPTED' } }),
    prisma.follow.count({ where: { followedId: userId } }),
    prisma.follow.count({ where: { followerId: userId } }),
    prisma.post.findMany({ where: { authorId: userId }, select: { id: true, content: true, category: true, createdAt: true, _count: { select: { comments: true, reactions: true } } }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.comment.findMany({ where: { authorId: userId }, select: { id: true, content: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 5 }),
    prisma.project.findMany({
      where: { ownerId: userId },
      select: {
        id: true, name: true, description: true, category: true, status: true, createdAt: true, coverImageUrl: true,
        skills: { select: { skill: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 12,
    }),
    prisma.post.findMany({ where: { authorId: userId, createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.comment.findMany({ where: { authorId: userId, createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.project.findMany({ where: { ownerId: userId, createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.xpEntry.aggregate({ where: { userId }, _sum: { points: true } }),
    prisma.learningEnrollment.count({ where: { userId, completedAt: null } }),
    prisma.learningProgress.count({ where: { enrollment: { userId } } }),
    prisma.learningSubmission.count({ where: { enrollment: { userId } } }),
    prisma.learningProgress.findMany({ where: { enrollment: { userId }, completedAt: { gte: since } }, select: { completedAt: true } }),
    prisma.learningSubmission.findMany({ where: { enrollment: { userId }, submittedAt: { gte: since } }, select: { submittedAt: true } }),
  ])
  const coverUrls = await resolveStorageMedia(projects.map((project) => project.coverImageUrl))
  const contributionMap = new Map<string, number>()
  for (const item of [...contributionPosts, ...contributionComments, ...contributionProjects]) {
    const date = item.createdAt.toISOString().slice(0, 10)
    contributionMap.set(date, (contributionMap.get(date) ?? 0) + 1)
  }
  for (const item of contributionLearningSteps) {
    const date = item.completedAt.toISOString().slice(0, 10)
    contributionMap.set(date, (contributionMap.get(date) ?? 0) + 1)
  }
  for (const item of contributionLearningProjects) {
    const date = item.submittedAt.toISOString().slice(0, 10)
    contributionMap.set(date, (contributionMap.get(date) ?? 0) + 1)
  }
  const contributionDays = Array.from({ length: 365 }, (_, index) => {
    const date = new Date(since)
    date.setUTCDate(date.getUTCDate() + index)
    const key = date.toISOString().slice(0, 10)
    return { date: key, count: contributionMap.get(key) ?? 0 }
  })
  const recentActivity = [
    ...posts.map((post) => ({ id: post.id, type: 'POST' as const, title: 'Publicou na comunidade', detail: post.content, createdAt: post.createdAt.toISOString(), likesCount: post._count.reactions, commentsCount: post._count.comments, category: post.category })),
    ...comments.map((comment) => ({ id: comment.id, type: 'COMMENT' as const, title: 'Participou numa conversa', detail: comment.content, createdAt: comment.createdAt.toISOString() })),
    ...projects.map((project) => ({ id: project.id, type: 'PROJECT' as const, title: `Criou o projecto ${project.name}`, detail: project.description, createdAt: project.createdAt.toISOString() })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8).map((activity) => ({
    ...activity,
    detail: activity.detail.length > 180 ? `${activity.detail.slice(0, 177).trimEnd()}...` : activity.detail,
  }))
  const latestPost = posts[0] ? {
    id: posts[0].id,
    type: 'POST' as const,
    title: 'Publicou na comunidade',
    detail: posts[0].content.length > 240 ? `${posts[0].content.slice(0, 237).trimEnd()}...` : posts[0].content,
    createdAt: posts[0].createdAt.toISOString(),
    likesCount: posts[0]._count.reactions,
    commentsCount: posts[0]._count.comments,
    category: posts[0].category,
  } : null

  return {
    ...publicProfile,
    performance: {
      postCount,
      commentCount,
      receivedReactions,
      projectCount,
      connectionCount: sentConnections + receivedConnections,
      followerCount,
      followingCount,
      learning: { ...learningLevel(xpAggregate._sum.points ?? 0), activeTracks, completedSteps, submittedProjects },
      contributionDays,
      latestPost,
      recentActivity,
      projects: projects.map((project) => ({
        id: project.id,
        name: project.name,
        coverImageUrl: project.coverImageUrl ? coverUrls.get(project.coverImageUrl) ?? project.coverImageUrl : null,
        description: project.description,
        category: project.category,
        status: project.status,
        skills: project.skills.map(({ skill }) => skill.name),
        createdAt: project.createdAt.toISOString(),
      })),
    },
  }
}

const directoryCategories = {
  development: ['desenvolv', 'develop', 'program', 'backend', 'frontend', 'engenh'],
  design: ['design', 'ux', 'ui', 'figma'],
  data: ['data', 'dados', 'python', 'analytics'],
} as const

async function loadListPublicProfiles(search = '', category?: keyof typeof directoryCategories) {
  const normalizedSearch = search.trim().replace(/^@/, '')
  const keywords = category ? directoryCategories[category] : []
  const profiles = await prisma.profile.findMany({
    where: {
      user: { isActive: true },
      ...(category ? {
        AND: [{
          OR: keywords.flatMap((word) => [
            { professionalArea: { contains: word, mode: 'insensitive' as const } },
            { skills: { some: { skill: { name: { contains: word, mode: 'insensitive' as const } } } } },
          ]),
        }],
      } : {}),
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
    orderBy: [{ user: { createdAt: 'desc' } }, { fullName: 'asc' }],
    take: 80,
  })
  return profiles.map((profile) => {
    const { email: _email, ...publicProfile } = toMemberProfile(profile)
    return publicProfile
  })
}

async function loadListRecentMemberAvatars() {
  const select = {
    username: true,
    profile: { select: { fullName: true, photoUrl: true } },
  } as const
  const withPhotos = await prisma.user.findMany({
    where: { isActive: true, profile: { is: { photoUrl: { not: null } } } },
    select,
    orderBy: { createdAt: 'desc' },
    take: 4,
  })
  const remaining = withPhotos.length < 4 ? await prisma.user.findMany({
    where: { isActive: true, username: { notIn: withPhotos.map((user) => user.username) } },
    select,
    orderBy: { createdAt: 'desc' },
    take: 4 - withPhotos.length,
  }) : []
  const users = [...withPhotos, ...remaining]
  const photoUrls = await resolveStorageMedia(users.map(({ profile }) => profile?.photoUrl ?? null))
  return users.map(({ username, profile }) => ({
    username,
    fullName: profile?.fullName ?? username,
    photoUrl: profile?.photoUrl ? photoUrls.get(profile.photoUrl) ?? profile.photoUrl : null,
  }))
}

async function writeUpdateMyProfile(userId: string, input: UpdateProfileInput) {
  const { username, skills, ...profileFields } = input
  const previousPhoto = input.photoUrl !== undefined
    ? (await prisma.profile.findUnique({ where: { userId }, select: { photoUrl: true } }))?.photoUrl
    : undefined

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
    if (previousPhoto && previousPhoto !== updated.photoUrl) await deleteProfilePhotoIfManaged(userId, previousPhoto)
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

export const getPublicProfile = cachedRead(loadGetPublicProfile, 20000, 250, "profiles")
export const listPublicProfiles = cachedRead(loadListPublicProfiles, 15000, 100, "profiles")
export const listRecentMemberAvatars = cachedRead(loadListRecentMemberAvatars, 15000, 1, "profiles")
export const updateMyProfile = invalidateAfterWrite(writeUpdateMyProfile, "profiles", "feed", "comments", "projects")
