import { useEffect, useState } from 'react'
import type { MemberProfile } from '@windlab/shared'
import { apiRequest } from '../../../services/apiClient'

export function useMembers() {
  const [members, setMembers] = useState<MemberProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest<{ members: MemberProfile[] }>('/profiles')
      .then(({ data }) => { if (active) setMembers(data.members) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os membros.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return { members, loading, error }
}
