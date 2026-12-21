import { ExternalLink, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { MemberProfile } from '@windlab/shared'
import { initials } from '../dashboard.utils'
import { apiRequest } from '../../../services/apiClient'
import type { MemberConnection } from '../dashboard.types'

export default function MemberDirectory({ members, loading, error, currentUsername, connectionError, connectionSaving, connectionFor, onConnect, onCancel, onOpenConnections }: {
  members: MemberProfile[]; loading: boolean; error: string; currentUsername: string; connectionError: string; connectionSaving: boolean
  connectionFor: (username: string) => { type: 'RECEIVED' | 'PENDING' | 'CONNECTED'; connection: MemberConnection } | null
  onConnect: (username: string) => Promise<boolean>; onCancel: (connectionId: string) => Promise<boolean>; onOpenConnections: () => void
}) {
  const [filter, setFilter] = useState('Todos')
  const [search, setSearch] = useState('')
  const [result, setResult] = useState<{ key: string; members: MemberProfile[]; error: string } | null>(null)
  const term = search.trim()
  const category = filter === 'Desenvolvimento' ? 'development' : filter === 'Design' ? 'design' : filter === 'Dados' ? 'data' : ''
  const requestKey = JSON.stringify([term, category])
  const needsRequest = Boolean(term || category)
  useEffect(() => {
    if (!needsRequest) return
    let active = true
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ search: term })
      if (category) params.set('category', category)
      apiRequest<{ members: MemberProfile[] }>(`/profiles?${params}`)
        .then(({ data }) => { if (active) setResult({ key: requestKey, members: data.members, error: '' }) })
        .catch((cause: unknown) => { if (active) setResult({ key: requestKey, members: [], error: cause instanceof Error ? cause.message : 'Não foi possível pesquisar membros.' }) })
    }, 220)
    return () => { active = false; window.clearTimeout(timer) }
  }, [term, category, requestKey, needsRequest])
  const searchResult = result?.key === requestKey ? result : null
  const searchLoading = needsRequest && !searchResult
  const searchError = needsRequest ? searchResult?.error : ''
  const sourceMembers = needsRequest ? searchResult?.members ?? [] : members
  // Keep the signed-in member visible in search results, so their own username can be found.
  const filtered = sourceMembers.filter((member) => needsRequest || member.username !== currentUsername)

  return (
    <section className="section-view">
      <div className="section-view-title">
        <span className="welcome-kicker">A TUA PRÓXIMA COLABORAÇÃO</span>
        <h2>Pessoas que fazem acontecer</h2>
        <p>Conhece talentos da comunidade e encontra quem partilha os teus interesses.</p>
      </div>
      <label className="member-directory-search">
        <Search size={16} />
        <input aria-label="Pesquisar membros" value={search} maxLength={80} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar por nome, @username, área ou competência" />
        {search && <button type="button" aria-label="Limpar pesquisa" onClick={() => setSearch('')}><X size={16} /></button>}
      </label>
      <div className="filter-chips">
        {['Todos', 'Desenvolvimento', 'Design', 'Dados'].map((item) => (
          <button className={filter === item ? 'chip-selected' : ''} onClick={() => setFilter(item)} key={item}>{item}</button>
        ))}
      </div>
      {((!needsRequest && error) || searchError || connectionError) && <div className="empty-state" role="alert">{searchError || connectionError || error}</div>}
      {(!needsRequest && loading) || searchLoading ? (
        <div className="empty-state" role="status">{searchLoading ? 'A pesquisar membros...' : 'A carregar membros...'}</div>
      ) : filtered.length ? (
        <div className="directory-grid">
          {filtered.map((member) => {
            const relation = connectionFor(member.username)
            const openProfile = () => { window.location.hash = `#/members/${encodeURIComponent(member.username)}` }
            return (
              <article className="directory-card member-directory-card" key={member.id}>
                <header className="member-card-heading">
                  <button className="member-name-link" onClick={openProfile}><h3>{member.fullName}</h3></button>
                  <p>{member.professionalArea || 'Membro WindLab'}</p>
                </header>
                <button className="profile-avatar-link" aria-label={`Ver perfil de ${member.fullName}`} onClick={openProfile}>
                  <span className="avatar member-directory-avatar">
                    {member.photoUrl ? <img src={member.photoUrl} alt="" loading="lazy" /> : initials(member.fullName)}
                  </span>
                </button>
                <div className="member-card-caption">
                  <span className="member-card-mini" aria-hidden="true">
                    {member.photoUrl ? <img src={member.photoUrl} alt="" loading="lazy" /> : initials(member.fullName)}
                  </span>
                  <span><b>@{member.username}</b><small>{member.bio || member.professionalArea || 'Membro WindLab'}</small></span>
                </div>
                <div className="member-directory-actions">
                  <button className="outline-action" onClick={openProfile}>Ver perfil <ExternalLink size={13} /></button>
                  {member.username === currentUsername ? <button className="button button-primary" disabled>O teu perfil</button>
                    : relation?.type === 'CONNECTED' ? <button className="button button-primary" disabled>Ligado</button>
                    : relation?.type === 'PENDING' ? <button className="button button-primary" disabled={connectionSaving} onClick={() => void onCancel(relation.connection.id)}>Pedido enviado</button>
                      : relation?.type === 'RECEIVED' ? <button className="button button-primary" onClick={onOpenConnections}>Responder</button>
                        : <button className="button button-primary" disabled={connectionSaving} onClick={() => void onConnect(member.username)}>Conectar</button>}
                </div>
              </article>
            )
          })}
        </div>
      ) : <div className="empty-state">{needsRequest ? 'Não encontrámos membros para esta pesquisa.' : 'Ainda não há outros perfis de membros disponíveis.'}</div>}
    </section>
  )
}
