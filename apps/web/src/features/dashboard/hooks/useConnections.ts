import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../../../services/apiClient'
import type { MemberConnection } from '../dashboard.types'

type ConnectionLists = { received: MemberConnection[]; sent: MemberConnection[]; connected: MemberConnection[] }
type ConnectionDisplayState = { type: 'RECEIVED' | 'PENDING' | 'CONNECTED'; connection: MemberConnection } | null

const emptyLists: ConnectionLists = { received: [], sent: [], connected: [] }

export function useConnections() {
  const [connections, setConnections] = useState<ConnectionLists>(emptyLists)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    const { data } = await apiRequest<ConnectionLists>('/connections')
    setConnections(data)
  }, [])

  useEffect(() => {
    let active = true
    apiRequest<ConnectionLists>('/connections')
      .then(({ data }) => { if (active) setConnections(data) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as ligações.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const stateFor = (username: string): ConnectionDisplayState => {
    const received = connections.received.find((item) => item.person.username === username)
    if (received) return { type: 'RECEIVED', connection: received }
    const sent = connections.sent.find((item) => item.person.username === username)
    if (sent) return { type: 'PENDING', connection: sent }
    const accepted = connections.connected.find((item) => item.person.username === username)
    return accepted ? { type: 'CONNECTED', connection: accepted } : null
  }

  const sendRequest = async (username: string) => {
    setSaving(true); setError('')
    try {
      await apiRequest(`/connections/${encodeURIComponent(username)}`, { method: 'POST' })
      await refresh()
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar o pedido de ligação.')
      return false
    } finally { setSaving(false) }
  }

  const decide = async (connectionId: string, status: 'ACCEPTED' | 'REJECTED') => {
    setSaving(true); setError('')
    try { await apiRequest(`/connections/${connectionId}`, { method: 'PATCH', body: JSON.stringify({ status }) }); await refresh(); return true }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível responder ao pedido.'); return false }
    finally { setSaving(false) }
  }

  const remove = async (connectionId: string) => {
    setSaving(true); setError('')
    try { await apiRequest(`/connections/${connectionId}`, { method: 'DELETE' }); await refresh(); return true }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível remover a ligação.'); return false }
    finally { setSaving(false) }
  }

  return { connections, loading, saving, error, stateFor, sendRequest, decide, remove }
}
