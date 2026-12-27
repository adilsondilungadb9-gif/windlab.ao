export type Section = 'Início' | 'Comunidade' | 'Explorar membros' | 'Ligações' | 'Projectos' | 'Actividades' | 'Aprendizagem' | 'Perfil' | 'Administração' | 'Guardados'

export type Post = {
  id: string
  author: { username: string; fullName: string; professionalArea: string | null; photoUrl: string | null }
  createdAt: string
  category: 'DISCUSSION' | 'QUESTION' | 'KNOWLEDGE' | 'ACHIEVEMENT' | 'PROJECT' | 'TECH_NEWS'
  content: string
  likesCount: number
  commentsCount: number
  likedByMe: boolean
  savedByMe: boolean
}

export type PostComment = {
  id: string
  postId: string
  content: string
  createdAt: string
  author: { username: string; fullName: string; photoUrl: string | null; professionalArea: string | null }
}

export type CommunityProject = {
  id: string
  name: string
  description: string
  coverImageUrl: string | null
  category: string
  status: 'IDEA' | 'IN_PROGRESS' | 'PAUSED' | 'COMPLETED'
  collaboratorsWanted: number
  createdAt: string
  owner: { username: string; fullName: string; photoUrl: string | null }
  skills: string[]
  collaborationRequestsCount: number
  requestedByMe: boolean
  myRequestStatus: CollaborationRequestStatus | null
  myRequestId: string | null
}

export type CollaborationRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED'
export type CollaborationRequest = {
  id: string
  projectId: string
  message: string
  status: CollaborationRequestStatus
  createdAt: string
  applicant: { username: string; fullName: string; photoUrl: string | null; professionalArea: string | null }
}

export type MemberConnection = {
  id: string
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  createdAt: string
  person: { id: string; username: string; fullName: string; photoUrl: string | null; professionalArea: string | null }
}

export type ProjectDraft = {
  name: string
  description: string
  coverData?: string
  removeCover?: boolean
  category: string
  status: CommunityProject['status']
  collaboratorsWanted: string
  skills: string
}

export type ProjectInvitation = { id: string; projectId: string; projectName: string; createdAt: string }
