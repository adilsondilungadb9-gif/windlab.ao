import { useEffect, useState } from 'react'
import { apiRequest } from '../../../services/apiClient'

export type CommunityEvent = {
  id: string
  title: string
  description: string
  imageUrl: string | null
  startsAt: string
  maxAttendees: number | null
  isPaid: boolean
  priceKz: number | null
  paymentExpress: string | null
  paymentIban: string | null
  location: string | null
  meetingUrl: string | null
  category: string
  status: 'DRAFT' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED'
  registrationsCount: number
  registeredByMe: boolean
}

export type EventDraft = { title: string; description: string; startsAt: string; location: string; meetingUrl: string; category: string; flyerData: string; maxAttendees: string; isPaid: boolean; priceKz: string; paymentExpress: string; paymentIban: string; removeFlyer?: boolean }
export type RegistrationDetails = { fullName: string; email: string; phone: string; notes: string }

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

  const register = async (event: CommunityEvent, details?: RegistrationDetails) => {
    setError('')
    const registered = !event.registeredByMe
    setEvents((current) => current.map((item) => item.id === event.id
      ? { ...item, registeredByMe: registered, registrationsCount: item.registrationsCount + (registered ? 1 : -1) }
      : item))
    try {
      const { data } = await apiRequest<{ eventId: string; registrationsCount: number; registeredByMe: boolean }>(`/events/${event.id}/registration`, {
        method: 'PUT', body: JSON.stringify({ registered, ...details }),
      })
      setEvents((current) => current.map((item) => item.id === event.id ? { ...item, ...data } : item))
      return true
    } catch (cause) {
      setEvents((current) => current.map((item) => item.id === event.id
        ? { ...item, registeredByMe: event.registeredByMe, registrationsCount: event.registrationsCount }
        : item))
      setError(cause instanceof Error ? cause.message : 'Não foi possível guardar a inscrição.')
      return false
    }
  }

  const create = async (draft: EventDraft) => {
    setSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ event: CommunityEvent; warning?: string }>('/events', {
        method: 'POST',
        body: JSON.stringify({
          ...draft,
          flyerData: draft.flyerData || undefined,
          maxAttendees: draft.maxAttendees ? Number(draft.maxAttendees) : null,
          priceKz: draft.isPaid ? Number(draft.priceKz) : null,
          startsAt: new Date(draft.startsAt).toISOString(),
          status: 'UPCOMING',
        }),
      })
      setEvents((current) => [...current, data.event].sort((a, b) => a.startsAt.localeCompare(b.startsAt)))
      setError(data.warning ?? '')
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar o evento.')
      return false
    } finally { setSaving(false) }
  }

  const update = async (id: string, draft: EventDraft) => {
    setSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ event: CommunityEvent; warning?: string }>(`/events/${id}`, {
        method: 'PATCH', body: JSON.stringify({
          ...draft, flyerData: draft.flyerData || undefined,
          maxAttendees: draft.maxAttendees ? Number(draft.maxAttendees) : null,
          priceKz: draft.isPaid ? Number(draft.priceKz) : null,
          startsAt: new Date(draft.startsAt).toISOString(),
        }),
      })
      setEvents((current) => current.map((event) => event.id === id ? data.event : event).sort((a, b) => a.startsAt.localeCompare(b.startsAt)))
      setError(data.warning ?? '')
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível actualizar a actividade.')
      return false
    } finally { setSaving(false) }
  }

  const remove = async (id: string) => {
    setSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ warning?: string }>(`/events/${id}`, { method: 'DELETE' })
      setEvents((current) => current.filter((event) => event.id !== id))
      setError(data.warning ?? '')
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível eliminar a actividade.')
      return false
    } finally { setSaving(false) }
  }

  return { events, loading, saving, error, register, create, update, remove }
}
