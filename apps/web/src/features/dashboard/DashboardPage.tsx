import { useState } from 'react'
import type { AuthUser } from '@windlab/shared'
import ProfileEditor from '../profile/ProfileEditor'
import DashboardSidebar from './components/DashboardSidebar'
import DashboardTopbar from './components/DashboardTopbar'
import DashboardRightRail from './components/DashboardRightRail'
import CommunityDiscovery from './components/CommunityDiscovery'
import FeedSection from './components/FeedSection'
import ProjectSection from './components/ProjectSection'
import MemberDirectory from './components/MemberDirectory'
import EventsSection from './components/EventsSection'
import ConnectionsSection from './components/ConnectionsSection'
import { useFeed } from './hooks/useFeed'
import { useProjects } from './hooks/useProjects'
import { useMembers } from './hooks/useMembers'
import { useEvents } from './hooks/useEvents'
import { useConnections } from './hooks/useConnections'
import type { Section } from './dashboard.types'
import '../../styles/dashboard.css'
import '../../styles/dashboard-explore.css'
import '../../styles/dashboard-brand.css'

function DashboardPage({ user, onLogout, onProfileUpdated }: { user: AuthUser; onLogout: () => Promise<void>; onProfileUpdated: () => Promise<void> }) {
  const [active, setActive] = useState<Section>('Início')
  const [query, setQuery] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const feed = useFeed()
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
    <DashboardSidebar user={user} active={active} mobileNav={mobileNav} logoutError={logoutError} onSelect={setActive} onLogout={() => void logout()} onCloseMobile={() => setMobileNav(false)} />
    <div className="app-main">
      <DashboardTopbar active={active} query={query} onQueryChange={setQuery} onOpenMobileNav={() => setMobileNav(true)} />
      <div className="app-content">
        <main className="feed-column">
          {active === 'Início' ? <CommunityDiscovery projects={projectData.projects} projectsLoading={projectData.loading} projectsError={projectData.error} onExploreMembers={() => setActive('Explorar membros')} onOpenProjects={() => setActive('Projectos')} onOpenCommunity={() => setActive('Comunidade')} /> : active !== 'Comunidade' && <section className="welcome-block"><div><span className="welcome-kicker">WINDLAB · COMUNIDADE</span><h1>{active}<span className="welcome-period">.</span></h1><p>Descobre o que está a acontecer em {active.toLowerCase()}.</p></div><div className="welcome-mark" aria-hidden="true"><span /><span /><span /></div></section>}
          {active === 'Início' || active === 'Comunidade'
            ? <FeedSection user={user} posts={feed.posts} loading={feed.loading} error={feed.error} publishing={feed.publishing} query={query} onPublish={feed.publish} onToggleLike={feed.toggleLike} onCommentAdded={feed.addCommentCount} />
            : active === 'Perfil'
              ? <ProfileEditor onSaved={onProfileUpdated} />
              : active === 'Projectos'
                ? <ProjectSection projects={projectData.projects} loading={projectData.loading} error={projectData.error} saving={projectData.saving} collaborationSaving={projectData.collaborationSaving} username={user.username} onCreate={projectData.create} onApply={projectData.apply} onLoadApplications={projectData.listApplications} onReview={projectData.review} onCancel={projectData.cancelApplication} />
                : active === 'Explorar membros'
                  ? <MemberDirectory members={memberData.members} loading={memberData.loading} error={memberData.error} currentUsername={user.username} connectionError={connectionData.error} connectionSaving={connectionData.saving} connectionFor={connectionData.stateFor} onConnect={connectionData.sendRequest} onCancel={connectionData.remove} onOpenConnections={() => setActive('Ligações')} />
                  : active === 'Ligações'
                    ? <ConnectionsSection connections={connectionData.connections} loading={connectionData.loading} saving={connectionData.saving} error={connectionData.error} onDecide={connectionData.decide} onRemove={connectionData.remove} />
                    : <EventsSection user={user} events={eventData.events} loading={eventData.loading} saving={eventData.saving} error={eventData.error} onRegister={eventData.register} onCreate={eventData.create} />}
        </main>
        <DashboardRightRail user={user} posts={feed.posts} members={memberData.members} onSelect={setActive} />
      </div>
    </div>
  </div>
}

export default DashboardPage
