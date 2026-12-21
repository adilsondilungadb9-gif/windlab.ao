import { useCallback, useEffect, useState } from 'react'
import { Activity, CalendarDays, CircleAlert, FolderKanban, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react'
import type { UserRole } from '@windlab/shared'
import { ApiRequestError, apiRequest } from '../../../services/apiClient'
import AdminCommunitySpaces from './AdminCommunitySpaces'

type AdminOverview = {
  members: number; activeMembers: number; moderators: number; admins: number
  posts: number; projects: number; upcomingEvents: number; pendingReports: number
}
type AdminAccount = {
  id: string; username: string; email: string; role: UserRole; isActive: boolean; createdAt: string
  profile: { fullName: string; photoUrl: string | null; professionalArea: string | null } | null
}

const initialOverview: AdminOverview = { members: 0, activeMembers: 0, moderators: 0, admins: 0, posts: 0, projects: 0, upcomingEvents: 0, pendingReports: 0 }
const roleLabels: Record<UserRole, string> = { MEMBER: 'Membro', MODERATOR: 'Moderador', ADMIN: 'Administrador' }

function errorMessage(error: unknown) {
  if (error instanceof ApiRequestError) return error.message
  return 'Não foi possível carregar os dados administrativos.'
}

function dateLabel(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' }).format(date)
}

export default function AdminPanel({ username }: { username: string }) {
  const [overview, setOverview] = useState(initialOverview)
  const [users, setUsers] = useState<AdminAccount[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState('')
  const [error, setError] = useState('')

  const loadOverview = useCallback(async () => {
    const { data } = await apiRequest<{ overview: AdminOverview }>('/admin/overview')
    setOverview(data.overview)
  }, [])

  const loadUsers = useCallback(async (term: string) => {
    const query = term.trim()
    const { data } = await apiRequest<{ users: AdminAccount[] }>(`/admin/users${query ? `?search=${encodeURIComponent(query)}` : ''}`)
    setUsers(data.users)
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.all([
      apiRequest<{ overview: AdminOverview }>('/admin/overview'),
      apiRequest<{ users: AdminAccount[] }>('/admin/users'),
    ]).then(([overviewResponse, usersResponse]) => {
      if (!active) return
      setOverview(overviewResponse.data.overview)
      setUsers(usersResponse.data.users)
    }).catch((cause: unknown) => { if (active) setError(errorMessage(cause)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers(search).catch((cause: unknown) => setError(errorMessage(cause)))
    }, 250)
    return () => window.clearTimeout(timer)
  }, [loadUsers, search])

  const updateAccount = async (account: AdminAccount, patch: { role?: UserRole; isActive?: boolean }) => {
    if (savingId) return
    setSavingId(account.id)
    setError('')
    try {
      const { data } = await apiRequest<{ user: AdminAccount }>(`/admin/users/${encodeURIComponent(account.id)}`, { method: 'PATCH', body: JSON.stringify(patch) })
      setUsers((current) => current.map((item) => item.id === account.id ? data.user : item))
      await loadOverview()
    } catch (cause) { setError(errorMessage(cause)) }
    finally { setSavingId('') }
  }

  const metrics = [
    { label: 'Membros', value: overview.members, detail: `${overview.activeMembers} contas activas`, icon: Users },
    { label: 'Administradores', value: overview.admins, detail: `${overview.moderators} moderadores`, icon: ShieldCheck },
    { label: 'Publicações', value: overview.posts, detail: 'Conteúdo na comunidade', icon: Activity },
    { label: 'Projectos', value: overview.projects, detail: `${overview.upcomingEvents} actividades próximas`, icon: FolderKanban },
  ]

  return <section className="section-view admin-panel" aria-labelledby="admin-title">
    <header className="admin-heading">
      <div><span className="welcome-kicker">WINDLAB · CONTROLO DA COMUNIDADE</span><h1 id="admin-title">Administração</h1><p>Gere acessos e acompanha o estado da comunidade.</p></div>
      <button className="outline-action" disabled={loading} onClick={() => { setLoading(true); setError(''); void Promise.all([loadOverview(), loadUsers(search)]).catch((cause: unknown) => setError(errorMessage(cause))).finally(() => setLoading(false)) }}><RefreshCw size={15} /> Actualizar</button>
    </header>

    {error && <div className="admin-error" role="alert"><CircleAlert size={17} />{error}</div>}

    <div className="admin-metrics" aria-label="Resumo da comunidade">
      {metrics.map(({ label, value, detail, icon: Icon }) => <article className="admin-metric" key={label}><div><span>{label}</span><Icon size={16} /></div><strong>{loading ? '—' : value}</strong><small>{detail}</small></article>)}
    </div>

    <AdminCommunitySpaces />
    <section className="admin-users-card" aria-labelledby="admin-users-title">
      <header className="admin-users-heading"><div><h2 id="admin-users-title">Contas e permissões</h2><p>Pesquisa, atribui papéis e controla o acesso dos membros.</p></div><span className="admin-report-count"><CircleAlert size={14} />{overview.pendingReports} denúncias por rever</span></header>
      <label className="admin-search"><Search size={16} /><input value={search} maxLength={80} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar por nome, username ou email" /><span className="sr-only">Pesquisar membros</span></label>
      {loading && users.length === 0 ? <div className="empty-state" role="status">A carregar contas...</div> : users.length ? <div className="admin-table-wrap"><table className="admin-table"><thead><tr><th scope="col">Membro</th><th scope="col">Registo</th><th scope="col">Papel</th><th scope="col">Acesso</th></tr></thead><tbody>
        {users.map((account) => {
          const name = account.profile?.fullName || account.username
          const isSelf = account.username.toLowerCase() === username.toLowerCase()
          return <tr key={account.id}>
            <td><div className="admin-account"><span className="admin-avatar">{account.profile?.photoUrl ? <img src={account.profile.photoUrl} alt="" /> : name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><span><strong>{name}{isSelf ? ' (tu)' : ''}</strong><small>@{account.username} · {account.email}</small></span></div></td>
            <td>{dateLabel(account.createdAt)}</td>
            <td><label className="sr-only" htmlFor={`role-${account.id}`}>Papel de {name}</label><select id={`role-${account.id}`} value={account.role} disabled={savingId === account.id || isSelf} onChange={(event) => void updateAccount(account, { role: event.target.value as UserRole })}>{Object.entries(roleLabels).map(([role, label]) => <option key={role} value={role}>{label}</option>)}</select></td>
            <td><button className={`admin-access ${account.isActive ? 'is-active' : 'is-suspended'}`} disabled={savingId === account.id || isSelf} onClick={() => void updateAccount(account, { isActive: !account.isActive })}>{savingId === account.id ? 'A guardar…' : account.isActive ? 'Activo' : 'Suspenso'}</button></td>
          </tr>
        })}
      </tbody></table></div> : <div className="empty-state">Não encontrámos contas para esta pesquisa.</div>}
      <footer className="admin-list-footer"><span>A mostrar até 100 contas mais recentes.</span><span><CalendarDays size={14} />Eventos criados na secção Actividades</span></footer>
    </section>
  </section>
}
