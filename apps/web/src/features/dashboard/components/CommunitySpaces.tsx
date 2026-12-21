import { useEffect, useState } from 'react'
import { ArrowRight, Users } from 'lucide-react'
import { apiRequest } from '../../../services/apiClient'

export type CommunitySpace = {
  id: string
  name: string
  description: string
  createdAt: string
}

export default function CommunitySpaces() {
  const [communities, setCommunities] = useState<CommunitySpace[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [selected, setSelected] = useState<CommunitySpace | null>(null)

  useEffect(() => {
    let active = true
    apiRequest<{ communities: CommunitySpace[] }>('/communities')
      .then(({ data }) => { if (active) setCommunities(data.communities) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar as comunidades.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selected) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelected(null) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [selected])

  return <section className="dashboard-section">
    <div className="collection-heading">
      <div><span className="welcome-kicker">COMEÇA POR AQUI</span><h2>Comunidades em destaque</h2></div>
      {communities.length > 3 && <button onClick={() => setShowAll(!showAll)}>{showAll ? 'Mostrar menos' : 'Ver todas'} <ArrowRight size={14} /></button>}
    </div>
    {loading ? <div className="empty-state" role="status">A carregar comunidades...</div>
      : error ? <div className="empty-state" role="alert">{error}</div>
        : communities.length === 0 ? <div className="empty-state">Ainda não existem comunidades em destaque.</div>
          : <div className="community-grid">
            {(showAll ? communities : communities.slice(0, 3)).map((community) => (
              <button className="community-card" key={community.id} onClick={() => setSelected(community)}>
                <span className="community-card-icon"><Users size={18} /></span>
                <span className="community-card-copy"><b>{community.name}</b><small>{community.description}</small></span>
                <span className="community-card-foot"><span>Ver detalhes</span><ArrowRight size={14} /></span>
              </button>
            ))}
          </div>}
    {selected && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null) }}>
      <section className="compose-modal community-detail" role="dialog" aria-modal="true" aria-labelledby="community-detail-title">
        <h2 id="community-detail-title">{selected.name}</h2>
        <p>{selected.description}</p>
        <button className="outline-action" autoFocus onClick={() => setSelected(null)}>Fechar</button>
      </section>
    </div>}
  </section>
}
