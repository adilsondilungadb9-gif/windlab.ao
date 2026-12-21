import { useEffect, useRef, useState } from 'react'
import { Bookmark, Check, Heart, Link, MessageCircle, MoreHorizontal, Pencil, Send, Trash2, X } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { Post } from '../dashboard.types'
import { categoryLabels, initials, postTime } from '../dashboard.utils'
import PostComments from './PostComments'
import './feed-post-actions.css'

type Props = {
  post: Post
  user: AuthUser
  photoUrl?: string | null
  commentsOpen: boolean
  onComments: () => void
  onCommentAdded: (id: string) => void
  onLike: (post: Post) => Promise<void>
  onEdit: (id: string, content: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onSave: (id: string, saved: boolean) => Promise<void>
}

export default function FeedPostCard({ post, user, photoUrl, commentsOpen, onComments, onCommentAdded, onLike, onEdit, onDelete, onSave }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'share' | null>(null)
  const [draft, setDraft] = useState(post.content)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const own = post.author.username.toLowerCase() === user.username.toLowerCase()
  const shareUrl = `${window.location.origin}${window.location.pathname}#/app?section=Comunidade&post=${encodeURIComponent(post.id)}`
  const openProfile = () => { window.location.hash = `#/members/${encodeURIComponent(post.author.username)}` }

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: PointerEvent) => { if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false) }
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape) }
  }, [menuOpen])

  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(() => setMessage(''), 3000)
    return () => window.clearTimeout(timer)
  }, [message])

  useEffect(() => {
    const sharedId = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('post')
    if (sharedId === post.id) document.getElementById('post-' + post.id)?.scrollIntoView({ block: 'start' })
  }, [post.id])

  const run = async (action: () => Promise<void>, success: string) => {
    setMenuOpen(false); setError(''); setBusy(true)
    try { await action(); setDialog(null); setMessage(success) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível concluir a ação.') }
    finally { setBusy(false) }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setDialog(null); setMessage('Ligação copiada.')
    } catch { setDialog('share') }
    setMenuOpen(false)
  }
  const openDialog = (value: 'edit' | 'delete' | 'share') => {
    setDraft(post.content); setError(''); setMenuOpen(false); setDialog(value)
  }

  return <article className="post-card" id={'post-' + post.id}>
    <div className="post-header">
      <button className="profile-avatar-link" aria-label={`Ver perfil de ${post.author.fullName}`} onClick={openProfile}>
        <div className="avatar">{post.author.photoUrl ? <img src={post.author.photoUrl} alt="" /> : initials(post.author.fullName)}</div>
      </button>
      <div className="post-author"><button className="post-author-link" onClick={openProfile}><b>{post.author.fullName}</b></button><span>{post.author.professionalArea ?? `@${post.author.username}`}</span></div>
      <span className="post-time">{postTime(post.createdAt)}</span>
      <div className="post-options" ref={menuRef}>
        <button className="post-more" aria-label="Mais opções da publicação" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal size={19} /></button>
        {menuOpen && <div className="post-options-menu">
          {own && <><button onClick={() => openDialog('edit')}><Pencil size={16} /> Editar</button>
            <button className="post-option-delete" onClick={() => openDialog('delete')}><Trash2 size={16} /> Eliminar</button></>}
          <button disabled={busy} onClick={() => void run(() => onSave(post.id, !post.savedByMe), post.savedByMe ? 'Removida dos guardados.' : 'Publicação guardada.')}><Bookmark size={16} /> {post.savedByMe ? 'Remover dos guardados' : 'Guardar'}</button>
          <button onClick={() => openDialog('share')}><Send size={16} /> Partilhar</button>
        </div>}
      </div>
    </div>
    <span className={`post-category category-${post.category.toLowerCase()}`}>{categoryLabels[post.category]}</span>
    <p className="post-content">{post.content}</p>
    <div className="post-actions">
      <button className={post.likedByMe ? 'liked' : ''} onClick={() => void onLike(post)}><Heart size={16} fill={post.likedByMe ? 'currentColor' : 'none'} />{post.likesCount}</button>
      <button aria-expanded={commentsOpen} onClick={onComments}><MessageCircle size={16} />{post.commentsCount} comentários</button>
      <button className="post-share" aria-label="Partilhar publicação" onClick={() => openDialog('share')}><Send size={15} /></button>
    </div>
    {message && <p className="post-action-message" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
    {commentsOpen && <PostComments postId={post.id} user={user} photoUrl={photoUrl} onCommentAdded={onCommentAdded} />}
    {dialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setDialog(null) }}>
      <section className="compose-modal post-action-dialog" role="dialog" aria-modal="true" aria-labelledby={'post-dialog-' + post.id}>
        <div className="modal-heading"><h2 id={'post-dialog-' + post.id}>{dialog === 'edit' ? 'Editar publicação' : dialog === 'delete' ? 'Eliminar publicação?' : 'Partilhar publicação'}</h2>
          <button className="icon-button" aria-label="Fechar" disabled={busy} onClick={() => setDialog(null)}><X size={18} /></button></div>
        {dialog === 'edit' ? <><textarea autoFocus aria-label="Texto da publicação" maxLength={5000} value={draft} onChange={(event) => setDraft(event.target.value)} />
          <div className="modal-bottom"><span>{draft.length}/5000</span><button className="button button-primary" disabled={busy || !draft.trim()} onClick={() => void run(() => onEdit(post.id, draft.trim()), 'Alterações guardadas.')}><Check size={15} /> Guardar alterações</button></div></>
          : dialog === 'delete' ? <><p>Esta ação elimina a publicação e os seus comentários.</p>
            <div className="modal-bottom"><button disabled={busy} onClick={() => setDialog(null)}>Cancelar</button><button className="post-option-delete" disabled={busy} onClick={() => void run(() => onDelete(post.id), 'Publicação eliminada.')}><Trash2 size={15} /> Eliminar</button></div></>
            : <><p>Copia a ligação para partilhar esta publicação.</p><input aria-label="Ligação da publicação" readOnly value={shareUrl} onFocus={(event) => event.target.select()} />
              <div className="modal-bottom"><span /><button className="button button-primary" onClick={() => void copy()}><Link size={15} /> Copiar ligação</button></div></>}
      </section>
    </div>}
  </article>
}
