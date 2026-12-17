import type { CommunityProject, Post } from './dashboard.types'

export const categoryLabels: Record<Post['category'], string> = {
  DISCUSSION: 'Discussão', QUESTION: 'Dúvida', KNOWLEDGE: 'Conhecimento',
  ACHIEVEMENT: 'Conquista', PROJECT: 'Projecto', TECH_NEWS: 'Notícia tech',
}

export const projectStatusLabels: Record<CommunityProject['status'], string> = {
  IDEA: 'Em ideia', IN_PROGRESS: 'Em desenvolvimento', PAUSED: 'Pausado', COMPLETED: 'Concluído',
}

export function postTime(value: string) {
  const elapsed = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (elapsed < 60) return 'agora'
  if (elapsed < 3600) return `há ${Math.floor(elapsed / 60)} min`
  if (elapsed < 86400) return `há ${Math.floor(elapsed / 3600)} h`
  return `há ${Math.floor(elapsed / 86400)} d`
}

export function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('')
}
