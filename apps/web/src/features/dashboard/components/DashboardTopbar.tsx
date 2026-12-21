import { Menu, Search } from 'lucide-react'
import type { Section } from '../dashboard.types'
import NotificationsMenu from './NotificationsMenu'

export default function DashboardTopbar({ active, query, onQueryChange, onOpenMobileNav }: {
  active: Section; query: string; onQueryChange: (query: string) => void
  onOpenMobileNav: () => void
}) {
  return <header className="app-topbar"><button className="app-mobile-toggle" onClick={onOpenMobileNav} aria-label="Abrir navegação"><Menu size={20} /></button><div className="app-breadcrumb">WindLab <span>/</span> <b>{active}</b></div><div className="topbar-tools"><label className="search-box"><Search size={16} /><input aria-label="Pesquisar na comunidade" value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Pesquisar na comunidade" /></label><NotificationsMenu /></div></header>
}
