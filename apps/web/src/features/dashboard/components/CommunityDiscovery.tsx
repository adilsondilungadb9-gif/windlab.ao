import { ArrowRight, Code2, Lightbulb, Users } from 'lucide-react'
import WindLabMark from '../../../components/WindLabMark'
import type { CommunityProject } from '../dashboard.types'
import { ProjectShowcase } from './ProjectSection'

const communities = [
  { name: 'Desenvolvimento', description: 'Constrói ideias com quem está a aprender e a criar.', count: '128 membros', icon: Code2, style: 'community-violet' },
  { name: 'Design & Produto', description: 'Partilha referências, processos e feedback.', count: '86 membros', icon: Lightbulb, style: 'community-blue' },
  { name: 'Carreiras Tech', description: 'Oportunidades, portfólios e crescimento profissional.', count: '64 membros', icon: Users, style: 'community-rose' },
]

export default function CommunityDiscovery({ projects, projectsLoading, projectsError, onExploreMembers, onOpenProjects, onOpenCommunity }: {
  projects: CommunityProject[]; projectsLoading: boolean; projectsError: string
  onExploreMembers: () => void; onOpenProjects: () => void; onOpenCommunity: () => void
}) {
  return <>
    <section className="discover-banner"><div className="discover-copy"><span className="welcome-kicker">A TUA COMUNIDADE TECH</span><h1>Encontra a tua<br />comunidade.</h1><p>Descobre pessoas, ideias e projectos que te ajudam a crescer.</p><button className="discover-action" onClick={onExploreMembers}>Explorar membros <ArrowRight size={16} /></button></div><div className="discover-art" aria-hidden="true"><span className="discover-orbit orbit-one" /><span className="discover-orbit orbit-two" /><div className="discover-mark"><WindLabMark /></div><span className="discover-glow" /></div></section>
    <section className="dashboard-section"><div className="collection-heading"><div><span className="welcome-kicker">COMEÇA POR AQUI</span><h2>Comunidades em destaque</h2></div><button onClick={onOpenCommunity}>Ver todas <ArrowRight size={14} /></button></div><div className="community-grid">{communities.map(({ name, description, count, icon: Icon, style }) => <button className={`community-card ${style}`} key={name} onClick={onOpenCommunity}><span className="community-card-icon"><Icon size={19} /></span><span className="community-card-copy"><b>{name}</b><small>{description}</small></span><span className="community-card-foot"><span>{count}</span><ArrowRight size={15} /></span></button>)}</div></section>
    <ProjectShowcase projects={projects} loading={projectsLoading} error={projectsError} onOpen={onOpenProjects} />
  </>
}
