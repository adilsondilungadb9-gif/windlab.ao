import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Plus, Users } from 'lucide-react'
import { apiRequest } from '../../../services/apiClient'
import type { CommunitySpace } from './CommunitySpaces'

export default function AdminCommunitySpaces() {
  const [communities, setCommunities] = useState<CommunitySpace[]>([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest<{ communities: CommunitySpace[] }>('/communities')
      .then(({ data }) => { if (active) setCommunities(data.communities) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as comunidades.') })
    return () => { active = false }
  }, [])

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    setMessage('')
    try {
      const { data } = await apiRequest<{ community: CommunitySpace }>('/communities', {
        method: 'POST', body: JSON.stringify({ name, description }),
      })
      setCommunities((current) => [data.community, ...current])
      setName('')
      setDescription('')
      setMessage('Comunidade criada com sucesso.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar a comunidade.')
    } finally { setSaving(false) }
  }

  return <section className="admin-users-card admin-community-spaces" aria-labelledby="admin-communities-title">
    <header className="admin-users-heading">
      <div><h2 id="admin-communities-title">Comunidades em destaque</h2><p>Cria os espaços apresentados na página inicial.</p></div>
      <Users size={20} />
    </header>
    <form onSubmit={create}>
      <label>Nome<input required minLength={3} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome da comunidade" /></label>
      <label>Descrição<textarea required minLength={10} maxLength={2000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Descreve o propósito da comunidade" /></label>
      <button className="button button-primary" disabled={saving || name.trim().length < 3 || description.trim().length < 10}><Plus size={16} />{saving ? 'A criar...' : 'Criar comunidade'}</button>
    </form>
    {message && <p role="status">{message}</p>}
    {error && <p className="comments-error" role="alert">{error}</p>}
    {communities.length > 0 && <ul>{communities.map((community) => <li key={community.id}><strong>{community.name}</strong><span>{community.description}</span></li>)}</ul>}
  </section>
}
