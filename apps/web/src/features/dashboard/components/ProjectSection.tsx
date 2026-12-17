import { useCallback, useState } from 'react'
import { ArrowRight, Code2, Lightbulb, Plus, X } from 'lucide-react'
import type { CollaborationRequest, CollaborationRequestStatus, CommunityProject, ProjectDraft } from '../dashboard.types'
import { projectStatusLabels } from '../dashboard.utils'
import ProjectCollaborationPanel from './ProjectCollaborationPanel'

type Props = {
  projects: CommunityProject[]
  loading: boolean
  error: string
  saving: boolean
  collaborationSaving: boolean
  username: string
  onCreate: (draft: ProjectDraft) => Promise<boolean>
  onApply: (projectId: string, message: string) => Promise<boolean>
  onLoadApplications: (projectId: string) => Promise<CollaborationRequest[]>
  onReview: (projectId: string, requestId: string, status: CollaborationRequestStatus) => Promise<CollaborationRequest | null>
  onCancel: (projectId: string, requestId: string) => Promise<boolean>
}

export function ProjectShowcase({ projects, loading, error, onOpen }: { projects: CommunityProject[]; loading: boolean; error: string; onOpen: () => void }) {
  return <section className="dashboard-section featured-projects"><div className="collection-heading"><div><span className="welcome-kicker">IDEIAS EM MOVIMENTO</span><h2>Projectos populares</h2></div><button onClick={onOpen}>Explorar <ArrowRight size={14} /></button></div>{loading ? <div className="empty-state">A carregar projectos...</div> : projects.length ? <div className="project-feature-grid">{projects.slice(0, 2).map((project, index) => <button className={`project-feature-card ${index ? 'feature-card-blue' : 'feature-card-pink'}`} key={project.id} onClick={onOpen}><span className="feature-card-art"><span className="feature-art-orbit" />{index ? <Lightbulb size={34} /> : <Code2 size={34} />}</span><span className="feature-card-info"><b>{project.name}</b><small>{project.description}</small><span className="feature-tags">{project.skills.join(' · ') || project.category}</span></span></button>)}</div> : <div className="empty-state">{error || 'Ainda não existem projectos. Cria o primeiro da comunidade.'}</div>}</section>
}

export default function ProjectSection({ projects, loading, error, saving, collaborationSaving, username, onCreate, onApply, onLoadApplications, onReview, onCancel }: Props) {
  const [filter, setFilter] = useState<'Todos' | CommunityProject['status']>('Todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [draft, setDraft] = useState<ProjectDraft>({ name: '', description: '', category: '', status: 'IDEA', collaboratorsWanted: '0', skills: '' })
  const [selectedProject, setSelectedProject] = useState<CommunityProject | null>(null)
  const loadSelectedApplications = useCallback(() => selectedProject ? onLoadApplications(selectedProject.id) : Promise.resolve([]), [onLoadApplications, selectedProject])
  const visibleProjects = projects.filter((project) => filter === 'Todos' || project.status === filter)

  const submit = async () => {
    if (await onCreate(draft)) {
      setDraft({ name: '', description: '', category: '', status: 'IDEA', collaboratorsWanted: '0', skills: '' })
      setModalOpen(false)
    }
  }

  return <section className="section-view"><div className="projects-title-row"><div className="section-view-title"><span className="welcome-kicker">IDEIAS EM MOVIMENTO</span><h2>Projectos da comunidade</h2><p>Descobre o que estamos a construir juntos.</p></div><button className="button button-primary project-create-action" onClick={() => setModalOpen(true)}><Plus size={15} /> Criar projecto</button></div><div className="filter-chips">{(['Todos', 'IDEA', 'IN_PROGRESS', 'PAUSED', 'COMPLETED'] as const).map((item) => <button className={filter === item ? 'chip-selected' : ''} onClick={() => setFilter(item)} key={item}>{item === 'Todos' ? item : projectStatusLabels[item]}</button>)}</div>{error && <div className="empty-state" role="alert">{error}</div>}{loading ? <div className="empty-state">A carregar projectos...</div> : visibleProjects.length ? <div className="directory-grid project-directory">{visibleProjects.map((project) => <article className="directory-card project-dir-card" key={project.id}><span className="project-icon"><Code2 size={17} /></span><span className="project-status"><i /> {projectStatusLabels[project.status]}</span><h3>{project.name}</h3><p>{project.description}</p><span className="project-category-label">{project.category} · por {project.owner.fullName}</span><div className="tag-list">{project.skills.map((skill) => <span key={skill}>{skill}</span>)}</div><div className="project-collaborator-info">{project.collaboratorsWanted > 0 ? `${project.collaboratorsWanted} vaga${project.collaboratorsWanted === 1 ? '' : 's'} para colaboração` : 'Sem vagas definidas'}</div><button className="outline-action project-application-open" onClick={() => setSelectedProject(project)}>{project.owner.username === username ? `Ver candidaturas (${project.collaborationRequestsCount})` : project.myRequestStatus ? project.myRequestStatus === 'PENDING' ? 'Ver candidatura pendente' : project.myRequestStatus === 'ACCEPTED' ? 'Candidatura aceite' : 'Candidatura rejeitada' : project.collaboratorsWanted > 0 && (project.status === 'IDEA' || project.status === 'IN_PROGRESS') ? 'Tenho interesse' : 'Ver projecto'} <ArrowRight size={13} /></button></article>)}</div> : <div className="empty-state">Ainda não há projectos nesta categoria.</div>}
    {selectedProject && <ProjectCollaborationPanel project={selectedProject} username={username} saving={collaborationSaving} error={error} onClose={() => setSelectedProject(null)} onApply={(message) => onApply(selectedProject.id, message)} onLoadApplications={loadSelectedApplications} onReview={(requestId, status) => onReview(selectedProject.id, requestId, status)} onCancel={(requestId) => onCancel(selectedProject.id, requestId)} />}
    {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setModalOpen(false) }}><section className="compose-modal project-modal" role="dialog" aria-modal="true" aria-labelledby="project-modal-title"><div className="modal-heading"><h2 id="project-modal-title">Criar projecto</h2><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Fechar" disabled={saving}><X size={18} /></button></div><div className="project-form"><label>Nome<input autoFocus maxLength={120} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Ex.: Plataforma de aprendizagem" /></label><label>Descrição<textarea maxLength={5000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="O que queres construir e que problema resolve?" /></label><div className="project-form-row"><label>Categoria<input maxLength={80} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder="Ex.: Educação" /></label><label>Estado<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as CommunityProject['status'] })}><option value="IDEA">Em ideia</option><option value="IN_PROGRESS">Em desenvolvimento</option><option value="PAUSED">Pausado</option><option value="COMPLETED">Concluído</option></select></label></div><div className="project-form-row"><label>Vagas para colaboradores<input type="number" min="0" max="30" value={draft.collaboratorsWanted} onChange={(event) => setDraft({ ...draft, collaboratorsWanted: event.target.value })} /></label><label>Competências (separadas por vírgula)<input maxLength={800} value={draft.skills} onChange={(event) => setDraft({ ...draft, skills: event.target.value })} placeholder="React, Design, Pesquisa" /></label></div>{error && <div className="form-error" role="alert">{error}</div>}<div className="modal-bottom"><span>O projecto ficará visível para membros com sessão iniciada.</span><button className="button button-primary" disabled={saving} onClick={() => void submit()}>{saving ? 'A guardar...' : 'Criar projecto'} <Plus size={15} /></button></div></div></section></div>}
  </section>
}
