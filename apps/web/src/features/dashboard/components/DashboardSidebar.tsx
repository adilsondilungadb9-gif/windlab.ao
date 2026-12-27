import { Bookmark, CalendarDays, CircleHelp, Code2, GraduationCap, Home, LogOut, MessageCircle, Settings, ShieldCheck, UserRoundPlus, Users } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { Section } from '../dashboard.types'
import { initials } from '../dashboard.utils'
import WindLabMark from '../../../components/WindLabMark'

const navItems: { label: Section; icon: typeof Home }[] = [
  { label: 'Início', icon: Home }, { label: 'Comunidade', icon: MessageCircle },
  { label: 'Explorar membros', icon: Users }, { label: 'Ligações', icon: UserRoundPlus }, { label: 'Projectos', icon: Code2 },
  { label: 'Actividades', icon: CalendarDays }, { label: 'Aprendizagem', icon: GraduationCap },
]

export default function DashboardSidebar({ user, photoUrl, active, mobileNav, logoutError, onSelect, onLogout, onCloseMobile }: {
  user: AuthUser | null; photoUrl?: string | null; active: Section | null; mobileNav: boolean; logoutError: string
  onSelect: (section: Section) => void; onLogout: () => void; onCloseMobile: () => void
}) {
  const name = user?.profile?.fullName ?? user?.username ?? ''
  const avatarText = initials(name)
  const select = (section: Section) => { onSelect(section); onCloseMobile() }
  const visibleNavItems = user?.role === 'ADMIN' ? [...navItems, { label: 'Administração' as const, icon: ShieldCheck }] : navItems
  return <>
    {mobileNav && <button className="app-scrim" aria-label="Fechar navegação" onClick={onCloseMobile} />}
    <aside className={`app-sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="sidebar-main">
        <button className="sidebar-brand" aria-label="Início WindLab" title="WindLab · Início" onClick={() => select('Início')}><WindLabMark /></button>
        <nav className="side-group" aria-label="Menu principal"><small className="side-label">MENU</small>{visibleNavItems.map(({ label, icon: Icon }) => <button key={label} className={`side-link ${active === label ? 'side-active' : ''}`} aria-label={label} title={label} aria-current={active === label ? 'page' : undefined} onClick={() => select(label)}><Icon size={18} /><span>{label}</span></button>)}</nav>
        {user && <div className="side-group"><small className="side-label">A TUA CONTA</small><button className={`side-link ${active === 'Perfil' ? 'side-active' : ''}`} aria-label="Editar perfil" title="Editar perfil" onClick={() => select('Perfil')}><Settings size={17} /><span>Editar perfil</span></button><button className={`side-link ${active === 'Guardados' ? 'side-active' : ''}`} aria-label="Guardados" title="Guardados" onClick={() => select('Guardados')}><Bookmark size={17} /><span>Guardados</span></button></div>}
        <div className="sidebar-bottom"><div className="sidebar-help" title="Ajuda"><CircleHelp size={17} /><span>Ajuda</span></div>{logoutError && <div className="logout-error" role="alert">{logoutError}</div>}{user ? <><button className="member-mini" aria-label={`Editar perfil de ${name}`} title={`Editar perfil de ${name}`} onClick={() => select('Perfil')}><div className="avatar avatar-user">{photoUrl ? <img src={photoUrl} alt="" /> : avatarText}</div><span><b>{name}</b><small>{user.role === 'ADMIN' ? 'Administrador' : 'Membro'}</small></span></button><button className="sidebar-logout" aria-label="Terminar sessão" title="Terminar sessão" onClick={onLogout}><LogOut size={17} /><span>Terminar sessão</span></button></> : <button className="sidebar-logout" aria-label="Entrar" title="Entrar" onClick={() => { window.location.hash = '#/login' }}><LogOut size={17} /><span>Entrar</span></button>}</div>
      </div>
    </aside>
  </>
}
