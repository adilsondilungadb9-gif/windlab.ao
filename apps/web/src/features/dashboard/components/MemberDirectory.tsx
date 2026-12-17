import { ExternalLink, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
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
  const [remoteMembers, setRemoteMembers] = useState<MemberProfile[] | null>(null)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState('')
  useEffect(() => {
    const term = search.trim()
    if (!term) { setRemoteMembers(null); setSearchError(''); setSearchLoading(false); return }
    let active = true
    const timer = window.setTimeout(() => {
      setSearchLoading(true)
      setSearchError('')
      apiRequest<{ members: MemberProfile[] }>(`/profiles?search=${encodeURIComponent(term)}`)
        .then(({ data }) => { if (active) setRemoteMembers(data.members) })
        .catch((cause: unknown) => { if (active) setSearchError(cause instanceof Error ? cause.message : 'Não foi possível pesquisar membros.') })
        .finally(() => { if (active) setSearchLoading(false) })
    }, 220)
    return () => { active = false; window.clearTimeout(timer) }
  }, [search])
  const sourceMembers = remoteMembers ?? members
  const filtered = useMemo(() => sourceMembers.filter((member) => {
    if (member.username === currentUsername) return false
    const matchesFilter = filter === 'Todos'
      || (filter === 'Desenvolvimento' && /develop|program|backend|frontend|engenh/i.test(`${member.professionalArea} ${member.skills.join(' ')}`))
      || (filter === 'Design' && /design|ux|ui|figma/i.test(`${member.professionalArea} ${member.skills.join(' ')}`))
      || (filter === 'Dados' && /data|dados|python|analytics/i.test(`${member.professionalArea} ${member.skills.join(' ')}`))
    return matchesFilter
  }), [sourceMembers, filter, currentUsername])

  return <section className="section-view"><div className="section-view-title"><span className="welcome-kicker">A TUA PRÓXIMA COLABORAÇÃO</span><h2>Pessoas que fazem acontecer</h2><p>Conhece talentos da comunidade e encontra quem partilha os teus interesses.</p></div><label className="member-directory-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar por nome, área ou competência" /></label><div className="filter-chips">{['Todos', 'Desenvolvimento', 'Design', 'Dados'].map((item) => <button className={filter === item ? 'chip-selected' : ''} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div>
    {(error || searchError || connectionError) && <div className="empty-state" role="alert">{searchError || connectionError || error}</div>}{loading || searchLoading ? <div className="empty-state" role="status">{searchLoading ? 'A pesquisar membros...' : 'A carregar membros...'}</div> : filtered.length ? <div className="directory-grid">{filtered.map((member) => { const relation = connectionFor(member.username); return <article className="directory-card member-directory-card" key={member.id}><div className="avatar member-directory-avatar">{member.photoUrl ? <img src={member.photoUrl} alt="" loading="lazy" /> : initials(member.fullName)}</div><h3>{member.fullName}</h3><span className="member-directory-handle">@{member.username}</span><p>{member.professionalArea || 'Membro WindLab'}{member.location ? ` · ${member.location}` : ''}</p><div className="member-directory-skills">{member.skills.slice(0, 3).map((skill) => <span key={skill}>{skill}</span>)}</div><div className="member-directory-actions"><button className="outline-action" onClick={() => { window.location.hash = `#/members/${encodeURIComponent(member.username)}` }}>Ver perfil <ExternalLink size={13} /></button>{relation?.type === 'CONNECTED' ? <button className="outline-action" disabled>Ligado</button> : relation?.type === 'PENDING' ? <button className="outline-action" disabled={connectionSaving} onClick={() => void onCancel(relation.connection.id)}>Pedido enviado</button> : relation?.type === 'RECEIVED' ? <button className="button button-primary" onClick={onOpenConnections}>Responder</button> : <button className="button button-primary" disabled={connectionSaving} onClick={() => void onConnect(member.username)}>Conectar</button>}</div></article> })}</div> : <div className="empty-state">{sourceMembers.length ? 'Não encontrámos membros para esta pesquisa.' : 'Ainda não há perfis de membros disponíveis.'}</div>}
  </section>
}
