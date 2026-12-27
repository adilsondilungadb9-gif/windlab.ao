import { useCallback, useEffect, useState } from 'react'
import type { AuthUser } from '@windlab/shared'
import ProfileEditor from '../profile/ProfileEditor'
import DashboardSidebar from './components/DashboardSidebar'
import DashboardTopbar from './components/DashboardTopbar'
import DashboardRightRail, { type DashboardProfile } from './components/DashboardRightRail'
import DashboardOverview from './components/DashboardOverview'
import CommunityDiscovery from './components/CommunityDiscovery'
import FeedSection from './components/FeedSection'
import ProjectSection from './components/ProjectSection'
import MemberDirectory from './components/MemberDirectory'
import EventsSection from './components/EventsSection'
import ConnectionsSection from './components/ConnectionsSection'
import AdminPanel from './components/AdminPanel'
import LearningSection from './components/LearningSection'
import { useFeed } from './hooks/useFeed'
import { useProjects } from './hooks/useProjects'
import { useMembers } from './hooks/useMembers'
import { useEvents } from './hooks/useEvents'
import { useConnections } from './hooks/useConnections'
import type { Section } from './dashboard.types'
import { apiRequest } from '../../services/apiClient'

function initialSection(): Section {
  const section = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('section')
  const sections: Section[] = ['Início', 'Comunidade', 'Explorar membros', 'Ligações', 'Projectos', 'Actividades', 'Aprendizagem', 'Perfil', 'Administração', 'Guardados']
  return sections.find((item) => item === section) ?? 'Início'
}

function DashboardPage({ user, onLogout, onProfileUpdated }: { user: AuthUser; onLogout: () => Promise<void>; onProfileUpdated: () => Promise<void> }) {
  const [active, setActive] = useState<Section>(initialSection)
  const [requestedProject, setRequestedProject] = useState<string | null>(null)
  const selectSection = (section: Section) => { setRequestedProject(null); setActive(section) }
  const openProject = (id: string) => { setRequestedProject(id); setActive('Projectos') }
  const [query, setQuery] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [profile, setProfile] = useState<DashboardProfile | null>(null)
  const refreshProfile = useCallback(async () => {
    try {
      const { data } = await apiRequest<{ profile: DashboardProfile }>(`/profiles/${encodeURIComponent(user.username)}`)
      setProfile(data.profile)
    } catch { setProfile(null) }
  }, [user.username])
  useEffect(() => { void refreshProfile() }, [refreshProfile])
  const profileUpdated = async () => { await onProfileUpdated(); await refreshProfile() }
  const feed = useFeed(active === 'Guardados')
  const projectData = useProjects()
  const memberData = useMembers()
  const eventData = useEvents()
  const connectionData = useConnections()
  const logout = async () => {
    setLogoutError('')
    try { await onLogout() }
    catch { setLogoutError('Não foi possível terminar a sessão. Tenta novamente.') }
  }

  return <div className="app-shell">
    <DashboardSidebar user={user} photoUrl={profile?.photoUrl} active={active} mobileNav={mobileNav} logoutError={logoutError} onSelect={selectSection} onLogout={() => void logout()} onCloseMobile={() => setMobileNav(false)} />
    <div className="app-main">
      <DashboardTopbar active={active} query={query} onQueryChange={setQuery} onOpenMobileNav={() => setMobileNav(true)} />
      <div className={`app-content ${active === 'Início' || active === 'Comunidade' ? 'has-right-rail' : 'has-no-rail'}`}>
        <main className="feed-column">
          {active === 'Início' && <><header className="workspace-heading"><span className="welcome-kicker">WINDLAB COMMUNITY</span><h1>O teu espaço</h1><p>Acompanha a tua rede e descobre o que a comunidade está a construir.</p></header><DashboardOverview received={connectionData.connections.received.length} sent={connectionData.connections.sent.length} connected={connectionData.connections.connected.length} /><CommunityDiscovery projects={projectData.projects} projectsLoading={projectData.loading} projectsError={projectData.error} onExploreMembers={() => selectSection('Explorar membros')} onOpenProjects={() => selectSection('Projectos')} onOpenProject={openProject} /></>}
          {active === 'Comunidade' && <header className="workspace-heading"><span className="welcome-kicker">WINDLAB COMMUNITY</span><h1>Comunidade</h1><p>Publicações e conversas dos membros.</p></header>}
          {active === 'Guardados' && <header className="workspace-heading"><span className="welcome-kicker">A TUA CONTA</span><h1>Guardados</h1><p>As tuas publicações guardadas.</p></header>}
          {active === 'Início' || active === 'Comunidade' || active === 'Guardados'
            ? <FeedSection user={user} photoUrl={profile?.photoUrl} posts={feed.posts} loading={feed.loading} error={feed.error} publishing={feed.publishing} query={query} followingOnly={feed.followingOnly} onFollowingChange={feed.setFollowingOnly} events={eventData.events} eventError={eventData.error} onRegisterEvent={eventData.register} onPublish={feed.publish} onToggleLike={feed.toggleLike} onCommentAdded={feed.addCommentCount} onEdit={feed.editPost} onDelete={feed.deletePost} onSave={feed.savePost} savedOnly={active === 'Guardados'} />
            : active === 'Perfil'
              ? <ProfileEditor onSaved={profileUpdated} />
              : active === 'Administração'
                ? user.role === 'ADMIN' ? <AdminPanel username={user.username} /> : <div className="empty-state" role="alert">Esta área está disponível apenas para administradores.</div>
              : active === 'Projectos'
                ? <ProjectSection initialProjectId={requestedProject} projects={projectData.projects} loading={projectData.loading} error={projectData.error} saving={projectData.saving} collaborationSaving={projectData.collaborationSaving} username={user.username} onCreate={projectData.create} onUpdate={projectData.update} onDelete={projectData.remove} onInvite={projectData.invite} invitations={projectData.invitations} invitationError={projectData.invitationError} onRefreshInvitations={projectData.refreshInvitations} onRespond={projectData.respond} onApply={projectData.apply} onLoadApplications={projectData.listApplications} onReview={projectData.review} onCancel={projectData.cancelApplication} />
                : active === 'Explorar membros'
                  ? <MemberDirectory members={memberData.members} loading={memberData.loading} error={memberData.error} currentUsername={user.username} connectionError={connectionData.error} connectionSaving={connectionData.saving} connectionFor={connectionData.stateFor} onConnect={connectionData.sendRequest} onCancel={connectionData.remove} onOpenConnections={() => setActive('Ligações')} />
                  : active === 'Ligações'
                    ? <ConnectionsSection connections={connectionData.connections} loading={connectionData.loading} saving={connectionData.saving} error={connectionData.error} onDecide={connectionData.decide} onRemove={connectionData.remove} onExplore={() => setActive('Explorar membros')} />
                    : active === 'Aprendizagem'
                      ? <LearningSection user={user} connectionState={connectionData.stateFor} onConnect={connectionData.sendRequest} onOpenConnections={() => setActive('Ligações')} onOpenEvents={() => setActive('Actividades')} connecting={connectionData.saving} />
                      : <EventsSection user={user} events={eventData.events} loading={eventData.loading} saving={eventData.saving} error={eventData.error} onRegister={eventData.register} onCreate={eventData.create} onUpdate={eventData.update} onDelete={eventData.remove} />}
        </main>
        {(active === 'Início' || active === 'Comunidade') && <DashboardRightRail user={user} profile={profile} posts={feed.posts} members={memberData.members} onSelect={setActive} />}
      </div>
    </div>
  </div>
}

export default DashboardPage
