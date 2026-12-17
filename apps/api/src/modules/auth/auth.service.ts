import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { Prisma, prisma } from '@windlab/database'
import type { AuthUser, ExperienceLevel } from '@windlab/shared'
import { env } from '../../config/env.js'
import { AppError } from '../../lib/AppError.js'
import type { LoginInput, RegisterInput } from './auth.schemas.js'

const BCRYPT_ROUNDS = 12
let dummyPasswordHash: Promise<string> | undefined

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function toAuthUser(user: {
  id: string
  email: string
  username: string
  role: AuthUser['role']
  createdAt: Date
  profile: { fullName: string; professionalArea: string | null; experienceLevel: ExperienceLevel | null } | null
}): AuthUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    profile: user.profile ? {
      fullName: user.profile.fullName,
      professionalArea: user.profile.professionalArea,
      experienceLevel: user.profile.experienceLevel,
    } : null,
  }
}

async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000)
  await prisma.session.deleteMany({ where: { expiresAt: { lte: new Date() } } })
  await prisma.session.create({ data: { userId, tokenHash: hashToken(token), expiresAt } })
  return { token, expiresAt }
}

export async function register(input: RegisterInput) {
  try {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)
    const user = await prisma.user.create({
      data: {
        email: input.email,
        username: input.username,
        passwordHash,
        profile: {
          create: {
            fullName: input.fullName,
            professionalArea: input.professionalArea,
            experienceLevel: input.experienceLevel,
          },
        },
      },
      include: { profile: true },
    })
    const session = await createSession(user.id)
    return { user: toAuthUser(user), ...session }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new AppError(409, 'ACCOUNT_ALREADY_EXISTS', 'Este email ou nome de utilizador já está em uso.')
    }
    throw error
  }
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findFirst({
    where: { OR: [{ email: input.identifier }, { username: input.identifier }] },
    include: { profile: true },
  })
  if (!dummyPasswordHash) dummyPasswordHash = bcrypt.hash(randomBytes(32).toString('hex'), BCRYPT_ROUNDS)
  const passwordHash = user?.passwordHash ?? await dummyPasswordHash
  const passwordMatches = await bcrypt.compare(input.password, passwordHash)

  if (!user || !passwordMatches || !user.isActive) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email/nome de utilizador ou palavra-passe inválidos.')
  }

  const session = await createSession(user.id)
  return { user: toAuthUser(user), ...session }
}

export async function getSession(token: string) {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: { include: { profile: true } } },
  })
  if (!session) return null
  if (session.expiresAt <= new Date() || !session.user.isActive) {
    await prisma.session.deleteMany({ where: { id: session.id } })
    return null
  }
  return { sessionId: session.id, user: toAuthUser(session.user) }
}

export async function revokeSession(token: string | undefined) {
  if (!token) return
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } })
}
