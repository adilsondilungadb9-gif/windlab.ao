import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../../../services/apiClient'
import type { CollaborationRequest, CollaborationRequestStatus, CommunityProject, ProjectDraft } from '../dashboard.types'

const emptyDraft: ProjectDraft = { name: '', description: '', category: '', status: 'IDEA', collaboratorsWanted: '0', skills: '' }

export function useProjects() {
  const [projects, setProjects] = useState<CommunityProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [collaborationSaving, setCollaborationSaving] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest<{ projects: CommunityProject[] }>('/projects')
      .then(({ data }) => { if (active) setProjects(data.projects) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os projectos.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const create = async (draft: ProjectDraft) => {
    setSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ project: CommunityProject }>('/projects', {
        method: 'POST',
        body: JSON.stringify({
          ...draft,
          collaboratorsWanted: Number(draft.collaboratorsWanted),
          skills: draft.skills.split(',').map((skill) => skill.trim()).filter(Boolean),
        }),
      })
      setProjects((current) => [data.project, ...current])
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar o projecto.')
      return false
    } finally { setSaving(false) }
  }

  const apply = async (projectId: string, message: string) => {
    setCollaborationSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ request: CollaborationRequest }>(`/projects/${projectId}/collaboration-requests`, {
        method: 'POST', body: JSON.stringify({ message }),
      })
      setProjects((current) => current.map((project) => project.id === projectId
        ? { ...project, requestedByMe: true, myRequestStatus: 'PENDING', myRequestId: data.request.id, collaborationRequestsCount: project.collaborationRequestsCount + 1 }
        : project))
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a candidatura.')
      return false
    } finally { setCollaborationSaving(false) }
  }

  const listApplications = useCallback(async (projectId: string) => {
    const { data } = await apiRequest<{ requests: CollaborationRequest[] }>(`/projects/${projectId}/collaboration-requests`)
    return data.requests
  }, [])

  const review = async (projectId: string, requestId: string, status: CollaborationRequestStatus) => {
    setCollaborationSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ request: CollaborationRequest }>(`/projects/${projectId}/collaboration-requests/${requestId}`, {
        method: 'PATCH', body: JSON.stringify({ status }),
      })
      return data.request
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível actualizar a candidatura.')
      return null
    } finally { setCollaborationSaving(false) }
  }

  const cancelApplication = async (projectId: string, requestId: string) => {
    setCollaborationSaving(true)
    setError('')
    try {
      await apiRequest<null>(`/projects/${projectId}/collaboration-requests/${requestId}`, { method: 'DELETE' })
      setProjects((current) => current.map((project) => project.id === projectId
        ? { ...project, requestedByMe: false, myRequestStatus: null, collaborationRequestsCount: Math.max(0, project.collaborationRequestsCount - 1) }
        : project))
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível cancelar a candidatura.')
      return false
    } finally { setCollaborationSaving(false) }
  }

  return { projects, loading, error, saving, collaborationSaving, create, apply, listApplications, review, cancelApplication, emptyDraft }
}
