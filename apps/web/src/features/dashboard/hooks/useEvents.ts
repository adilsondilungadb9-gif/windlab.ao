import { useEffect, useState } from 'react'
import { apiRequest } from '../../../services/apiClient'

export type CommunityEvent = {
  id: string
  title: string
  description: string
  startsAt: string
  location: string | null
  meetingUrl: string | null
  category: string
  status: 'DRAFT' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED'
  registrationsCount: number
  registeredByMe: boolean
}

export type EventDraft = { title: string; description: string; startsAt: string; location: string; meetingUrl: string; category: string }

export function useEvents() {
  const [events, setEvents] = useState<CommunityEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest<{ events: CommunityEvent[] }>('/events')
      .then(({ data }) => { if (active) setEvents(data.events) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os eventos.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const register = async (event: CommunityEvent) => {
    const registered = !event.registeredByMe
    setEvents((current) => current.map((item) => item.id === event.id
      ? { ...item, registeredByMe: registered, registrationsCount: item.registrationsCount + (registered ? 1 : -1) }
      : item))
    try {
      const { data } = await apiRequest<{ eventId: string; registrationsCount: number; registeredByMe: boolean }>(`/events/${event.id}/registration`, {
        method: 'PUT', body: JSON.stringify({ registered }),
      })
      setEvents((current) => current.map((item) => item.id === event.id ? { ...item, ...data } : item))
    } catch (cause) {
      setEvents((current) => current.map((item) => item.id === event.id
        ? { ...item, registeredByMe: event.registeredByMe, registrationsCount: event.registrationsCount }
        : item))
      setError(cause instanceof Error ? cause.message : 'Não foi possível guardar a inscrição.')
    }
  }

  const create = async (draft: EventDraft) => {
    setSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ event: CommunityEvent }>('/events', {
        method: 'POST',
        body: JSON.stringify({ ...draft, startsAt: new Date(draft.startsAt).toISOString(), status: 'UPCOMING' }),
      })
      setEvents((current) => [...current, data.event].sort((a, b) => a.startsAt.localeCompare(b.startsAt)))
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar o evento.')
      return false
    } finally { setSaving(false) }
  }

  return { events, loading, saving, error, register, create }
}
