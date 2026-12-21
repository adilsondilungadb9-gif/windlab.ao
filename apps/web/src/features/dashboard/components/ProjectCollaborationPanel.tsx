import { useEffect, useState } from 'react'
import { Check, X, X as CloseIcon } from 'lucide-react'
import type { CollaborationRequest, CollaborationRequestStatus, CommunityProject } from '../dashboard.types'
import { initials, postTime } from '../dashboard.utils'
import { ProjectCover } from './ProjectCover'
import { ProjectOwnerActions } from './ProjectOwnerActions'

export default function ProjectCollaborationPanel({ project, username, saving, error, onClose, onApply, onLoadApplications, onReview, onCancel, onEdit, onDelete, onInvite }: {
  project: CommunityProject
  username: string
  saving: boolean
  error: string
  onClose: () => void
  onApply: (message: string) => Promise<boolean>
  onLoadApplications: () => Promise<CollaborationRequest[]>
  onReview: (requestId: string, status: CollaborationRequestStatus) => Promise<CollaborationRequest | null>
  onCancel: (requestId: string) => Promise<boolean>
  onEdit: () => void
  onDelete: () => Promise<boolean>
  onInvite: (username: string) => Promise<void>
}) {
  const isOwner = project.owner.username === username
  const [requests, setRequests] = useState<CollaborationRequest[]>([])
  const [loading, setLoading] = useState(isOwner)
  const [message, setMessage] = useState('')
  const [panelError, setPanelError] = useState('')

  useEffect(() => {
    if (!isOwner) return
    let active = true
    onLoadApplications().then((result) => { if (active) setRequests(result) })
      .catch((cause: unknown) => { if (active) setPanelError(cause instanceof Error ? cause.message : 'Não foi possível carregar as candidaturas.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [isOwner, onLoadApplications])

  const apply = async () => {
    if (await onApply(message)) { setMessage(''); onClose() }
  }
  const review = async (requestId: string, status: CollaborationRequestStatus) => {
    const updated = await onReview(requestId, status)
    if (updated) setRequests((current) => current.map((request) => request.id === requestId ? updated : request))
  }
  const cancel = async () => { if (project.myRequestId && await onCancel(project.myRequestId)) onClose() }

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose() }}><section className="compose-modal collaboration-modal" role="dialog" aria-modal="true" aria-labelledby="collaboration-title"><div className="modal-heading"><h2 id="collaboration-title">{isOwner ? 'Candidaturas ao projecto' : project.collaboratorsWanted > 0 && (project.status === 'IDEA' || project.status === 'IN_PROGRESS') ? 'Candidatar-me ao projecto' : 'Detalhes do projecto'}</h2><button className="icon-button" onClick={onClose} aria-label="Fechar"><CloseIcon size={18} /></button></div><div className="collaboration-project-summary"><ProjectCover url={project.coverImageUrl} name={project.name} /><b>{project.name}</b><span>{project.category} · {project.owner.fullName}</span><p>{project.description}</p></div>
    {isOwner && <ProjectOwnerActions onEdit={onEdit} onDelete={onDelete} onInvite={onInvite} saving={saving} />}
    {isOwner ? loading ? <div className="empty-state">A carregar candidaturas...</div> : requests.length ? <div className="application-list">{requests.map((request) => <article className="application-card" key={request.id}><div className="application-person"><div className="avatar">{request.applicant.photoUrl ? <img src={request.applicant.photoUrl} alt="" /> : initials(request.applicant.fullName)}</div><span><b>{request.applicant.fullName}</b><small>@{request.applicant.username}{request.applicant.professionalArea ? ` · ${request.applicant.professionalArea}` : ''}</small></span><small>{postTime(request.createdAt)}</small></div><p>{request.message}</p>{request.status === 'PENDING' ? <div className="application-actions"><button className="outline-action" disabled={saving} onClick={() => void review(request.id, 'REJECTED')}><X size={14} /> Rejeitar</button><button className="button button-primary" disabled={saving} onClick={() => void review(request.id, 'ACCEPTED')}><Check size={14} /> Aceitar</button></div> : <span className={`application-status application-${request.status.toLowerCase()}`}>{request.status === 'ACCEPTED' ? 'Candidatura aceite' : 'Candidatura rejeitada'}</span>}</article>)}</div> : <div className="empty-state">Ainda não recebeste candidaturas para este projecto.</div>
      : project.myRequestStatus ? <div className="application-state"><p>{project.myRequestStatus === 'PENDING' ? 'A tua candidatura está pendente de análise.' : project.myRequestStatus === 'ACCEPTED' ? 'A tua candidatura foi aceite.' : 'A tua candidatura foi rejeitada.'}</p>{project.myRequestStatus === 'PENDING' && <button className="outline-action" disabled={saving} onClick={() => void cancel()}>Cancelar candidatura</button>}</div>
        : project.collaboratorsWanted < 1 || (project.status !== 'IDEA' && project.status !== 'IN_PROGRESS') ? <div className="empty-state">Este projecto não está a aceitar candidaturas neste momento.</div>
          : <div className="project-form"><label>Mensagem ao responsável<textarea autoFocus maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Conta porque queres colaborar e o que podes contribuir." /></label><span className="collaboration-hint">Entre 10 e 1000 caracteres.</span><div className="modal-bottom"><span>{message.length}/1000 · {project.collaboratorsWanted} vaga{project.collaboratorsWanted === 1 ? '' : 's'} anunciada{project.collaboratorsWanted === 1 ? '' : 's'}</span><button className="button button-primary" disabled={saving || message.trim().length < 10} onClick={() => void apply()}>{saving ? 'A enviar...' : 'Enviar candidatura'}</button></div></div>}
    {(panelError || error) && <div className="form-error" role="alert">{panelError || error}</div>}
  </section></div>
}
