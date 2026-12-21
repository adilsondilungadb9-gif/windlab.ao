import { useState } from 'react'
import { Pencil, Send, Trash2 } from 'lucide-react'

export function ProjectOwnerActions({ onEdit, onDelete, onInvite, saving }: {
  onEdit: () => void; onDelete: () => Promise<boolean>; onInvite: (username: string) => Promise<void>; saving: boolean
}) {
  const [username, setUsername] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [inviting, setInviting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const invite = async () => {
    setInviting(true)
    setError('')
    setMessage('')
    try { await onInvite(username); setUsername(''); setMessage('Convite enviado.') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível enviar o convite.') }
    finally { setInviting(false) }
  }
  return <section className="project-owner-actions">
    <div className="project-owner-buttons">
      <button className="outline-action" disabled={saving} onClick={onEdit}><Pencil size={14} /> Editar</button>
      <button className="outline-action" disabled={saving} onClick={() => setConfirmDelete(!confirmDelete)}><Trash2 size={14} /> Eliminar</button>
    </div>
    {confirmDelete && <div className="project-delete-confirm">
      <span>Eliminar este projecto e as suas candidaturas?</span>
      <button className="outline-action" disabled={saving} onClick={() => void onDelete()}>Confirmar eliminação</button>
      <button className="outline-action" onClick={() => setConfirmDelete(false)}>Cancelar</button>
    </div>}
    <form onSubmit={(event) => { event.preventDefault(); void invite() }}>
      <label htmlFor="invite-username">Convidar membro</label>
      <div><input id="invite-username" value={username} onChange={(event) => setUsername(event.target.value)} placeholder="Username do membro" maxLength={80} />
        <button className="outline-action" disabled={inviting || username.trim().length < 2}><Send size={14} /> Convidar</button></div>
    </form>
    {message && <p role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </section>
}
