import { ArrowRight } from 'lucide-react'
import WindLabMark from '../../../components/WindLabMark'
import type { CommunityProject } from '../dashboard.types'
import { ProjectShowcase } from './ProjectSection'
import CommunitySpaces from './CommunitySpaces'

export default function CommunityDiscovery({ projects, projectsLoading, projectsError, onExploreMembers, onOpenProjects, onOpenProject }: {
  projects: CommunityProject[]; projectsLoading: boolean; projectsError: string
  onExploreMembers: () => void; onOpenProjects: () => void; onOpenProject: (id: string) => void
}) {
  return <>
    <section className="discover-banner"><div className="discover-copy"><span className="welcome-kicker">A TUA COMUNIDADE TECH</span><h1>Encontra a tua<br />comunidade.</h1><p>Descobre pessoas, ideias e projectos que te ajudam a crescer.</p><button className="discover-action" onClick={onExploreMembers}>Explorar membros <ArrowRight size={16} /></button></div><div className="discover-art" aria-hidden="true"><span className="discover-orbit orbit-one" /><span className="discover-orbit orbit-two" /><div className="discover-mark"><WindLabMark /></div><span className="discover-glow" /></div></section>
    <CommunitySpaces />
    <ProjectShowcase projects={projects} loading={projectsLoading} error={projectsError} onOpen={onOpenProjects} onOpenProject={onOpenProject} />
  </>
}
