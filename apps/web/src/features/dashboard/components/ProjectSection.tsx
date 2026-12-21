import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, Plus, X } from 'lucide-react'
import type { CollaborationRequest, CollaborationRequestStatus, CommunityProject, ProjectDraft, ProjectInvitation } from '../dashboard.types'
import { initials, projectStatusLabels } from '../dashboard.utils'
import ProjectCollaborationPanel from './ProjectCollaborationPanel'
import ProjectCard from './ProjectCard'
import { ProjectCover, ProjectCoverPicker } from './ProjectCover'
import ProjectDetailsDialog from './ProjectDetailsDialog'

type Props = {
  initialProjectId?: string | null
  projects: CommunityProject[]
  loading: boolean
  error: string
  saving: boolean
  collaborationSaving: boolean
  username: string
  onCreate: (draft: ProjectDraft) => Promise<boolean>
  onUpdate: (id: string, draft: ProjectDraft) => Promise<boolean>
  onDelete: (id: string) => Promise<boolean>
  onInvite: (id: string, username: string) => Promise<void>
  invitations: ProjectInvitation[]
  invitationError: string
  onRefreshInvitations: () => Promise<void>
  onRespond: (id: string, accept: boolean) => Promise<void>
  onApply: (projectId: string, message: string) => Promise<boolean>
  onLoadApplications: (projectId: string) => Promise<CollaborationRequest[]>
  onReview: (projectId: string, requestId: string, status: CollaborationRequestStatus) => Promise<CollaborationRequest | null>
  onCancel: (projectId: string, requestId: string) => Promise<boolean>
}

export function ProjectShowcase({ projects, loading, error, onOpen, onOpenProject }: { projects: CommunityProject[]; loading: boolean; error: string; onOpen: () => void; onOpenProject: (id: string) => void }) {
  const [preview, setPreview] = useState<CommunityProject | null>(null)
  return <section className="dashboard-section featured-projects">
    <div className="collection-heading">
      <div><span className="welcome-kicker">IDEIAS EM MOVIMENTO</span><h2>Projectos populares</h2></div>
      <button onClick={onOpen}>Explorar <ArrowRight size={14} /></button>
    </div>
    {loading ? <div className="empty-state">A carregar projectos...</div> : projects.length ? (
      <div className="project-feature-grid">{projects.slice(0, 2).map((project) => (
        <button type="button" className="project-feature-card project-feature-preview" key={project.id} onClick={() => setPreview(project)}>
          <span className="project-feature-image"><ProjectCover url={project.coverImageUrl} name={project.name} /><span className="project-feature-status">{projectStatusLabels[project.status]}</span></span>
          <span className="project-feature-copy"><small>{project.category}</small><strong>{project.name}</strong><span className="project-feature-description">{project.description}</span></span>
          <span className="project-feature-footer"><span className="project-feature-owner"><span className="avatar">{project.owner.photoUrl ? <img src={project.owner.photoUrl} alt="" /> : initials(project.owner.fullName)}</span>{project.owner.fullName}</span><span className="project-feature-arrow"><ArrowRight size={16} /></span></span>
        </button>
      ))}</div>
    ) : <div className="empty-state">{error || 'Ainda não existem projectos.'}</div>}
    {preview && <ProjectDetailsDialog project={preview} projects={projects} onSelectProject={setPreview} onClose={() => setPreview(null)} onOpenProject={() => { const id = preview.id; setPreview(null); onOpenProject(id) }} />}
  </section>
}
export default function ProjectSection({ projects, loading, error, saving, collaborationSaving, username, initialProjectId, onCreate, onUpdate, onDelete, onInvite, invitations, invitationError, onRefreshInvitations, onRespond, onApply, onLoadApplications, onReview, onCancel }: Props) {
  const [filter, setFilter] = useState<'Todos' | CommunityProject['status']>('Todos')
  const [modalOpen, setModalOpen] = useState(false)
  const [coverBusy, setCoverBusy] = useState(false)
  const [draft, setDraft] = useState<ProjectDraft>({ name: '', description: '', category: '', status: 'IDEA', collaboratorsWanted: '0', skills: '' })
  const [selectedProject, setSelectedProject] = useState<CommunityProject | null>(() => projects.find((project) => project.id === initialProjectId) ?? null)
  const [editingProject, setEditingProject] = useState<CommunityProject | null>(null)
  useEffect(() => { void onRefreshInvitations() }, [onRefreshInvitations])
  const loadSelectedApplications = useCallback(() => selectedProject ? onLoadApplications(selectedProject.id) : Promise.resolve([]), [onLoadApplications, selectedProject])
  const visibleProjects = projects.filter((project) => filter === 'Todos' || project.status === filter)

  const submit = async () => {
    if (await (editingProject ? onUpdate(editingProject.id, draft) : onCreate(draft))) {
      setDraft({ name: '', description: '', category: '', status: 'IDEA', collaboratorsWanted: '0', skills: '' })
      setModalOpen(false)
      setEditingProject(null)
    }
  }

  const createNew = () => {
    setEditingProject(null)
    setDraft({ name: '', description: '', category: '', status: 'IDEA', collaboratorsWanted: '0', skills: '' })
    setModalOpen(true)
  }
  const edit = (project: CommunityProject) => {
    setEditingProject(project)
    setDraft({ name: project.name, description: project.description, category: project.category, status: project.status,
      collaboratorsWanted: String(project.collaboratorsWanted), skills: project.skills.join(', ') })
    setSelectedProject(null)
    setModalOpen(true)
  }

  return <section className="section-view projects-view">
    <div className="projects-title-row">
      <div className="section-view-title"><h2>Projectos da comunidade</h2><p>Descobre os projectos e encontra oportunidades de colaboração.</p></div>
      <button className="button button-primary project-create-action" onClick={createNew}><Plus size={15} /> Criar projecto</button>
    </div>
    <div className="filter-chips">
      {(['Todos', 'IDEA', 'IN_PROGRESS', 'PAUSED', 'COMPLETED'] as const).map((item) => (
        <button className={filter === item ? 'chip-selected' : ''} onClick={() => setFilter(item)} key={item}>{item === 'Todos' ? item : projectStatusLabels[item]}</button>
      ))}
    </div>
    {invitationError && <div className="form-error" role="alert">{invitationError}</div>}
    {invitations.length > 0 && <section className="project-invitations">
      <h3>Convites recebidos</h3>
      {invitations.map((invitation) => <div key={invitation.id}>
        <span>{invitation.projectName}</span>
        <button className="outline-action" disabled={collaborationSaving} onClick={() => void onRespond(invitation.id, false)}>Recusar</button>
        <button className="button button-primary" disabled={collaborationSaving} onClick={() => void onRespond(invitation.id, true)}>Aceitar</button>
      </div>)}
    </section>}
    {error && <div className="empty-state" role="alert">{error}</div>}
    {loading ? <div className="empty-state">A carregar projectos...</div> : visibleProjects.length ? (
      <div className="project-tile-grid">
        {visibleProjects.map((project) => <ProjectCard key={project.id} project={project} username={username} onOpen={() => setSelectedProject(project)} onEdit={() => edit(project)} />)}
      </div>
    ) : <div className="empty-state">Ainda não há projectos nesta categoria.</div>}
    {selectedProject && <ProjectCollaborationPanel onEdit={() => edit(selectedProject)} onDelete={async () => { const removed = await onDelete(selectedProject.id); if (removed) setSelectedProject(null); return removed }} onInvite={(name) => onInvite(selectedProject.id, name)} project={selectedProject} username={username} saving={collaborationSaving} error={error} onClose={() => setSelectedProject(null)} onApply={(message) => onApply(selectedProject.id, message)} onLoadApplications={loadSelectedApplications} onReview={(requestId, status) => onReview(selectedProject.id, requestId, status)} onCancel={(requestId) => onCancel(selectedProject.id, requestId)} />}
    {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving && !coverBusy) setModalOpen(false) }}><section className="compose-modal project-modal" role="dialog" aria-modal="true" aria-labelledby="project-modal-title"><div className="modal-heading"><h2 id="project-modal-title">{editingProject ? 'Editar projecto' : 'Criar projecto'}</h2><button className="icon-button" onClick={() => setModalOpen(false)} aria-label="Fechar" disabled={saving || coverBusy}><X size={18} /></button></div><div className="project-form"><ProjectCoverPicker value={draft.coverData} existingUrl={draft.removeCover || draft.coverData ? null : editingProject?.coverImageUrl} disabled={saving} onBusyChange={setCoverBusy} onRemove={() => setDraft((current) => ({ ...current, coverData: '', removeCover: true }))} onChange={(coverData) => setDraft((current) => ({ ...current, coverData, removeCover: false }))} /><label>Nome<input autoFocus maxLength={120} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Ex.: Plataforma de aprendizagem" /></label><label>Descrição<textarea maxLength={5000} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="O que queres construir e que problema resolve?" /></label><div className="project-form-row"><label>Categoria<input maxLength={80} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} placeholder="Ex.: Educação" /></label><label>Estado<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as CommunityProject['status'] })}><option value="IDEA">Em ideia</option><option value="IN_PROGRESS">Em desenvolvimento</option><option value="PAUSED">Pausado</option><option value="COMPLETED">Concluído</option></select></label></div><div className="project-form-row"><label>Vagas para colaboradores<input type="number" min="0" max="30" value={draft.collaboratorsWanted} onChange={(event) => setDraft({ ...draft, collaboratorsWanted: event.target.value })} /></label><label>Competências (separadas por vírgula)<input maxLength={800} value={draft.skills} onChange={(event) => setDraft({ ...draft, skills: event.target.value })} placeholder="React, Design, Pesquisa" /></label></div>{error && <div className="form-error" role="alert">{error}</div>}<div className="modal-bottom"><span>O projecto ficará visível para membros com sessão iniciada.</span><button className="button button-primary" disabled={saving || coverBusy} onClick={() => void submit()}>{saving ? 'A guardar...' : editingProject ? 'Guardar alterações' : 'Criar projecto'} <Plus size={15} /></button></div></div></section></div>}
  </section>
}
