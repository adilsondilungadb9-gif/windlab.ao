import { useMemo, useState } from 'react'
import { Check, ChevronDown, Plus, Send, X } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { Post } from '../dashboard.types'
import { categoryLabels, initials } from '../dashboard.utils'
import FeedPostCard from './FeedPostCard'
import FeedEventHighlights from './FeedEventHighlights'
import type { CommunityEvent, RegistrationDetails } from '../hooks/useEvents'

type Props = {
  user: AuthUser
  photoUrl?: string | null
  posts: Post[]
  loading: boolean
  error: string
  publishing: boolean
  query: string
  followingOnly: boolean
  onFollowingChange: (following: boolean) => void
  events: CommunityEvent[]
  eventError: string
  onRegisterEvent: (event: CommunityEvent, details?: RegistrationDetails) => Promise<boolean>
  onCommentAdded: (postId: string) => void
  onPublish: (content: string) => Promise<boolean>
  onToggleLike: (post: Post) => Promise<void>
  onEdit: (id: string, content: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
  onSave: (id: string, saved: boolean) => Promise<void>
  savedOnly?: boolean
}

export default function FeedSection({ user, photoUrl, posts, loading, error, publishing, query, followingOnly, onFollowingChange, events, eventError, onRegisterEvent, onPublish, onToggleLike, onCommentAdded, onEdit, onDelete, onSave, savedOnly = false }: Props) {
  const [composeOpen, setComposeOpen] = useState(false)
  const [draft, setDraft] = useState('')
  const [sent, setSent] = useState(false)
  const [openComments, setOpenComments] = useState<string | null>(null)
  const name = user.profile?.fullName ?? user.username
  const memberInitials = initials(name)
  const filteredPosts = useMemo(() => posts.filter((post) => `${post.author.fullName} ${post.author.username} ${post.content} ${categoryLabels[post.category]}`.toLowerCase().includes(query.toLowerCase())), [posts, query])

  const publish = async () => {
    if (await onPublish(draft)) {
      setDraft('')
      setComposeOpen(false)
      setSent(true)
      window.setTimeout(() => setSent(false), 2600)
    }
  }

  return <>
    {!savedOnly && <><div className="compose-card"><div className="avatar avatar-user">{photoUrl ? <img src={photoUrl} alt="" /> : memberInitials}</div><button className="compose-prompt" onClick={() => setComposeOpen(true)}>Partilha uma ideia com a comunidade...</button><button className="compose-add" onClick={() => setComposeOpen(true)} aria-label="Criar publicação"><Plus size={18} /></button></div>
    <div className="feed-toolbar"><div className="feed-tabs"><button className={'feed-tab' + (!followingOnly ? ' active-tab' : '')} aria-pressed={!followingOnly} onClick={() => onFollowingChange(false)}>Para ti</button><button className={'feed-tab' + (followingOnly ? ' active-tab' : '')} aria-pressed={followingOnly} onClick={() => onFollowingChange(true)}>A seguir</button></div><span className="filter-button">Mais recentes <ChevronDown size={14} /></span></div></>}
    {sent && <div className="success-toast"><Check size={16} /> A tua publicação foi adicionada ao feed.</div>}
    {error && <div className="empty-state" role="alert">{error}</div>}
    {!savedOnly && !followingOnly && <FeedEventHighlights events={events} user={user} query={query} onRegister={onRegisterEvent} error={eventError} />}
    {loading ? <div className="empty-state" role="status">A carregar publicações...</div> : filteredPosts.length ? filteredPosts.map((post) =>
      <FeedPostCard key={post.id} post={post} user={user} photoUrl={photoUrl} commentsOpen={openComments === post.id}
        onComments={() => setOpenComments((current) => current === post.id ? null : post.id)}
        onCommentAdded={onCommentAdded} onLike={onToggleLike} onEdit={onEdit} onDelete={onDelete} onSave={onSave} />
    ) : <div className="empty-state">{savedOnly ? 'Ainda não tens publicações guardadas.' : query ? 'Não encontrámos publicações para esta pesquisa.' : 'Ainda não há publicações. Sê a primeira pessoa a partilhar uma ideia.'}</div>}
    {composeOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !publishing) setComposeOpen(false) }}><section className="compose-modal" role="dialog" aria-modal="true" aria-labelledby="compose-title"><div className="modal-heading"><h2 id="compose-title">Criar publicação</h2><button className="icon-button" onClick={() => setComposeOpen(false)} aria-label="Fechar" disabled={publishing}><X size={18} /></button></div><div className="modal-author"><div className="avatar avatar-user">{photoUrl ? <img src={photoUrl} alt="" /> : memberInitials}</div><span><b>{name}</b><small>A publicar para a comunidade</small></span></div><textarea autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={5000} placeholder="O que gostarias de partilhar?" /><div className="modal-bottom"><span>{draft.length}/5000 · Partilha conhecimento, dúvidas ou conquistas.</span><button className="button button-primary" disabled={!draft.trim() || publishing} onClick={() => void publish()}>{publishing ? 'A publicar...' : 'Publicar'} <Send size={15} /></button></div></section></div>}
  </>
}
