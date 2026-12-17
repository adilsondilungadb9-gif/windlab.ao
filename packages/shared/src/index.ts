export type UserRole = 'MEMBER' | 'MODERATOR' | 'ADMIN'

export type ApiSuccess<T> = {
  data: T
  meta?: { cursor?: string; hasMore?: boolean }
}

export type ApiError = {
  error: { code: string; message: string; details?: unknown }
}

export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'PROFESSIONAL'

export type AuthUser = {
  id: string
  email: string
  username: string
  role: UserRole
  createdAt: string
  profile: {
    fullName: string
    professionalArea: string | null
    experienceLevel: ExperienceLevel | null
  } | null
}

export type MemberProfile = {
  id: string
  username: string
  email?: string
  role: UserRole
  memberSince: string
  fullName: string
  bio: string | null
  photoUrl: string | null
  professionalArea: string | null
  experienceLevel: ExperienceLevel | null
  location: string | null
  websiteUrl: string | null
  githubUrl: string | null
  linkedinUrl: string | null
  skills: string[]
}

export type PublicProfileActivity = {
  id: string
  type: 'POST' | 'COMMENT' | 'PROJECT'
  title: string
  detail: string
  createdAt: string
}

export type PublicProfileProject = {
  id: string
  name: string
  description: string
  category: string
  status: 'IDEA' | 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED'
  skills: string[]
  createdAt: string
}

export type PublicProfilePerformance = {
  postCount: number
  commentCount: number
  receivedReactions: number
  projectCount: number
  connectionCount: number
  recentActivity: PublicProfileActivity[]
  projects: PublicProfileProject[]
}
