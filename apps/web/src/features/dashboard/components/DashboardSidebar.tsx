import { Bookmark, CalendarDays, CircleHelp, Code2, Home, LogOut, MessageCircle, Settings, UserRoundPlus, Users } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { Section } from '../dashboard.types'
import { initials } from '../dashboard.utils'
import WindLabMark from '../../../components/WindLabMark'

const navItems: { label: Section; icon: typeof Home }[] = [
  { label: 'Início', icon: Home }, { label: 'Comunidade', icon: MessageCircle },
  { label: 'Explorar membros', icon: Users }, { label: 'Ligações', icon: UserRoundPlus }, { label: 'Projectos', icon: Code2 },
  { label: 'Actividades', icon: CalendarDays },
]

export default function DashboardSidebar({ user, active, mobileNav, logoutError, onSelect, onLogout, onCloseMobile }: {
  user: AuthUser; active: Section; mobileNav: boolean; logoutError: string
  onSelect: (section: Section) => void; onLogout: () => void; onCloseMobile: () => void
}) {
  const name = user.profile?.fullName ?? user.username
  const avatarText = initials(name)
  const select = (section: Section) => { onSelect(section); onCloseMobile() }
  return <>
    {mobileNav && <button className="app-scrim" aria-label="Fechar navegação" onClick={onCloseMobile} />}
    <aside className={`app-sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="sidebar-main">
        <button className="sidebar-brand" aria-label="Início WindLab" onClick={() => select('Início')}><WindLabMark /><span>windlab</span></button>
        <div className="side-group"><small className="side-label">MENU</small>{navItems.map(({ label, icon: Icon }) => <button key={label} className={`side-link ${active === label ? 'side-active' : ''}`} aria-current={active === label ? 'page' : undefined} onClick={() => select(label)}><Icon size={17} /><span>{label}</span>{label === 'Comunidade' && <span className="side-badge">4</span>}</button>)}</div>
        <div className="side-group"><small className="side-label">A TUA CONTA</small><button className={`side-link ${active === 'Perfil' ? 'side-active' : ''}`} onClick={() => select('Perfil')}><Settings size={16} /><span>Editar perfil</span></button><button className="side-link" onClick={() => select('Início')}><Bookmark size={16} /><span>Guardados</span></button></div>
        <div className="sidebar-bottom"><div className="sidebar-help"><CircleHelp size={16} /><span>Precisas de ajuda?</span></div>{logoutError && <div className="logout-error" role="alert">{logoutError}</div>}<button className="member-mini" onClick={onLogout}><div className="avatar avatar-user">{avatarText}</div><span><b>{name}</b><small>Membro · Terminar sessão</small></span><LogOut size={15} /></button></div>
      </div>
    </aside>
  </>
}
