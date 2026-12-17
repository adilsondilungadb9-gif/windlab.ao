import { useMemo, useState } from 'react'
import { Check, ChevronDown, Heart, MessageCircle, Plus, Send, X } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { Post } from '../dashboard.types'
import { categoryLabels, initials, postTime } from '../dashboard.utils'
import PostComments from './PostComments'

type Props = {
  user: AuthUser
  posts: Post[]
  loading: boolean
  error: string
  publishing: boolean
  query: string
  onCommentAdded: (postId: string) => void
  onPublish: (content: string) => Promise<boolean>
  onToggleLike: (post: Post) => Promise<void>
}

export default function FeedSection({ user, posts, loading, error, publishing, query, onPublish, onToggleLike, onCommentAdded }: Props) {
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
    <div className="compose-card"><div className="avatar avatar-user">{memberInitials}</div><button className="compose-prompt" onClick={() => setComposeOpen(true)}>Partilha uma ideia com a comunidade...</button><button className="compose-add" onClick={() => setComposeOpen(true)} aria-label="Criar publicação"><Plus size={18} /></button></div>
    <div className="feed-toolbar"><div className="feed-tabs"><button className="feed-tab active-tab">Para ti</button><button className="feed-tab">A seguir</button></div><button className="filter-button">Mais recentes <ChevronDown size={14} /></button></div>
    {sent && <div className="success-toast"><Check size={16} /> A tua publicação foi adicionada ao feed.</div>}
    {error && <div className="empty-state" role="alert">{error}</div>}
    {loading ? <div className="empty-state" role="status">A carregar publicações...</div> : filteredPosts.length ? filteredPosts.map((post) => {
      const avatarText = initials(post.author.fullName)
      return <article className="post-card" key={post.id}><div className="post-header"><div className={`avatar avatar-${avatarText.toLowerCase()}`}>{avatarText}</div><div className="post-author"><button className="post-author-link" onClick={() => { window.location.hash = `#/members/${encodeURIComponent(post.author.username)}` }}><b>{post.author.fullName}</b></button><span>{post.author.professionalArea ?? `@${post.author.username}`}</span></div><span className="post-time">{postTime(post.createdAt)}</span><button className="post-more" aria-label="Mais opções">···</button></div><span className={`post-category category-${post.category.toLowerCase()}`}>{categoryLabels[post.category]}</span><p className="post-content">{post.content}</p><div className="post-actions"><button className={post.likedByMe ? 'liked' : ''} onClick={() => void onToggleLike(post)}><Heart size={16} fill={post.likedByMe ? 'currentColor' : 'none'} />{post.likesCount}</button><button aria-expanded={openComments === post.id} onClick={() => setOpenComments((current) => current === post.id ? null : post.id)}><MessageCircle size={16} />{post.commentsCount} comentários</button><button className="post-share" aria-label="Partilhar publicação"><Send size={15} /></button></div>{openComments === post.id && <PostComments postId={post.id} user={user} onCommentAdded={onCommentAdded} />}</article>
    }) : <div className="empty-state">{query ? `Não encontrámos publicações para “${query}”.` : 'Ainda não há publicações. Sê a primeira pessoa a partilhar uma ideia.'}</div>}
    {composeOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !publishing) setComposeOpen(false) }}><section className="compose-modal" role="dialog" aria-modal="true" aria-labelledby="compose-title"><div className="modal-heading"><h2 id="compose-title">Criar publicação</h2><button className="icon-button" onClick={() => setComposeOpen(false)} aria-label="Fechar" disabled={publishing}><X size={18} /></button></div><div className="modal-author"><div className="avatar avatar-user">{memberInitials}</div><span><b>{name}</b><small>A publicar para a comunidade</small></span></div><textarea autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={5000} placeholder="O que gostarias de partilhar?" /><div className="modal-bottom"><span>{draft.length}/5000 · Partilha conhecimento, dúvidas ou conquistas.</span><button className="button button-primary" disabled={!draft.trim() || publishing} onClick={() => void publish()}>{publishing ? 'A publicar...' : 'Publicar'} <Send size={15} /></button></div></section></div>}
  </>
}
