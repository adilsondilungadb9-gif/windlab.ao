import { ArrowRight, Pencil } from 'lucide-react'
import type { CommunityProject } from '../dashboard.types'
import { projectStatusLabels } from '../dashboard.utils'
import { ProjectCover } from './ProjectCover'

export default function ProjectCard({ project, username, onOpen, onEdit }: {
  project: CommunityProject; username: string; onOpen: () => void; onEdit: () => void
}) {
  const owner = project.owner.username.trim().toLowerCase() === username.trim().toLowerCase()
  const action = owner ? 'Gerir projecto'
    : project.myRequestStatus ? 'Ver candidatura'
      : project.collaboratorsWanted > 0 && ['IDEA', 'IN_PROGRESS'].includes(project.status) ? 'Colaborar' : 'Ver projecto'

  return <article className="project-tile">
    <ProjectCover url={project.coverImageUrl} name={project.name} />
    <div className="project-tile-content">
      <div className="project-tile-meta"><span>{project.category}</span><span>{projectStatusLabels[project.status]}</span></div>
      <h3>{project.name}</h3>
      <p>{project.description}</p>
      <div className="project-tile-footer">
        <span>Por {project.owner.fullName}</span>
        <div className="project-tile-actions">
          {owner && <button className="project-tile-action project-edit-action" onClick={onEdit}><Pencil size={14} /> Editar</button>}
          <button className="project-tile-action" onClick={onOpen}>{action} <ArrowRight size={14} /></button>
        </div>
      </div>
    </div>
  </article>
}
