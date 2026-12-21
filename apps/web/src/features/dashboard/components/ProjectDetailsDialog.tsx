import { useEffect, useMemo, useRef } from 'react'
import { ArrowRight, CalendarDays, Code2, Layers, Users, X } from 'lucide-react'
import type { CommunityProject } from '../dashboard.types'
import { initials, projectStatusLabels } from '../dashboard.utils'
import { ProjectCover } from './ProjectCover'

function similarProjects(project: CommunityProject, projects: CommunityProject[]) {
  const skills = new Set(project.skills.map((skill) => skill.trim().toLowerCase()))
  return projects
    .filter((item) => item.id !== project.id)
    .map((item) => ({
      item,
      score: (item.category.trim().toLowerCase() === project.category.trim().toLowerCase() ? 3 : 0)
        + item.skills.filter((skill) => skills.has(skill.trim().toLowerCase())).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.item.createdAt.localeCompare(a.item.createdAt))
    .slice(0, 4)
    .map(({ item }) => item)
}

export default function ProjectDetailsDialog({ project, projects, onClose, onOpenProject, onSelectProject }: {
  project: CommunityProject; projects: CommunityProject[]; onClose: () => void
  onOpenProject: () => void; onSelectProject: (project: CommunityProject) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const suggestions = useMemo(() => similarProjects(project, projects), [project, projects])
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => { if (element?.open) element.close() }
  }, [])
  useEffect(() => { dialog.current?.scrollTo({ top: 0 }) }, [project.id])

  return <dialog ref={dialog} className="project-details-dialog" aria-labelledby="project-details-title"
    onCancel={(event) => { event.preventDefault(); onClose() }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div className="project-details-inner">
      <header className="project-details-hero">
        {project.coverImageUrl && <div className="project-details-backdrop" aria-hidden="true"><img src={project.coverImageUrl} alt="" /></div>}
        <button type="button" className="project-details-close" onClick={onClose} aria-label="Fechar detalhes" autoFocus><X size={19} /></button>
        <div className="project-details-intro">
          <div className="project-details-poster">
            {project.coverImageUrl ? <ProjectCover url={project.coverImageUrl} name={project.name} /> : <Layers size={40} aria-hidden="true" />}
          </div>
          <div className="project-details-heading">
            <span className="project-details-category">{project.category}</span>
            <h2 id="project-details-title">{project.name}</h2>
            <div className="project-details-labels"><span>{projectStatusLabels[project.status]}</span><span><Users size={14} /> {project.collaboratorsWanted} vagas</span></div>
            <p className="project-details-description">{project.description.length > 280 ? project.description.slice(0, 277).trimEnd() + '…' : project.description}</p>
            <button type="button" className="project-details-open" onClick={onOpenProject}>Ver projecto <ArrowRight size={16} /></button>
          </div>
        </div>
        {project.description.length > 280 && <section className="project-details-section"><h3>Sobre o projecto</h3><p className="project-details-description">{project.description}</p></section>}
      </header>
      <div className="project-details-body">
        <div className="project-details-facts">
          <a className="project-details-owner" href={'#/members/' + encodeURIComponent(project.owner.username)} onClick={onClose}>
            <span className="avatar">{project.owner.photoUrl ? <img src={project.owner.photoUrl} alt="" /> : initials(project.owner.fullName)}</span>
            <span><small>Responsável</small><b>{project.owner.fullName}</b></span>
          </a>
          <span className="project-details-date"><CalendarDays size={16} /> {new Date(project.createdAt).toLocaleDateString('pt-PT')}</span>
        </div>
        {project.skills.length > 0 && <section className="project-details-section"><h3><Code2 size={17} /> Competências</h3>
          <div className="project-details-labels">{project.skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
        </section>}
        <section className="project-details-section">
          <h3>Projectos semelhantes</h3>
          {suggestions.length ? <div className="project-details-suggestions">
            {suggestions.map((item) => <button type="button" className="project-details-suggestion" key={item.id} onClick={() => onSelectProject(item)}>
              <span className="project-details-suggestion-cover"><ProjectCover url={item.coverImageUrl} name={item.name} /></span>
              <span><b>{item.name}</b><small>{item.category} · {item.owner.fullName}</small></span>
            </button>)}
          </div> : <p className="project-details-empty">Ainda não há projectos com a mesma categoria ou competências.</p>}
        </section>
      </div>
    </div>
  </dialog>
}
