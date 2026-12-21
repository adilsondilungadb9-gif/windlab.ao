import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Send } from 'lucide-react'
import type { AuthUser } from '@windlab/shared'
import type { PostComment } from '../dashboard.types'
import { apiRequest } from '../../../services/apiClient'
import { initials, postTime } from '../dashboard.utils'

export default function PostComments({ postId, user, photoUrl, onCommentAdded }: { postId: string; user: AuthUser; photoUrl?: string | null; onCommentAdded: (postId: string) => void }) {
  const [comments, setComments] = useState<PostComment[]>([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const name = user.profile?.fullName ?? user.username

  useEffect(() => {
    let active = true
    apiRequest<{ comments: PostComment[] }>(`/posts/${postId}/comments`)
      .then(({ data }) => { if (active) setComments(data.comments) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os comentários.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [postId])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!content.trim()) return
    setSaving(true)
    setError('')
    try {
      const { data } = await apiRequest<{ comment: PostComment }>(`/posts/${postId}/comments`, {
        method: 'POST', body: JSON.stringify({ content: content.trim() }),
      })
      setComments((current) => [...current, data.comment])
      setContent('')
      onCommentAdded(postId)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível publicar o comentário.')
    } finally { setSaving(false) }
  }

  return (
    <section className="post-comments" aria-label="Comentários">
      <div className="comments-list">
        {loading ? (
          <p className="comments-feedback">A carregar comentários...</p>
        ) : comments.length ? (
          comments.map((comment) => (
            <article className="comment-item" key={comment.id}>
              <button
                className="profile-avatar-link"
                aria-label={`Ver perfil de ${comment.author.fullName}`}
                onClick={() => { window.location.hash = `#/members/${encodeURIComponent(comment.author.username)}` }}
              >
                <span className="avatar">
                  {comment.author.photoUrl ? <img src={comment.author.photoUrl} alt="" /> : initials(comment.author.fullName)}
                </span>
              </button>
              <div className="comment-body">
                <div className="comment-meta">
                  <button
                    className="comment-author-link"
                    onClick={() => { window.location.hash = `#/members/${encodeURIComponent(comment.author.username)}` }}
                  >
                    {comment.author.fullName}
                  </button>
                  <span>{postTime(comment.createdAt)}</span>
                </div>
                <p>{comment.content}</p>
              </div>
            </article>
          ))
        ) : (
          <p className="comments-feedback">Ainda não há comentários. Inicia a conversa.</p>
        )}
        {error && <p className="comments-error" role="alert">{error}</p>}
      </div>
      <form className="comment-form" onSubmit={submit}>
        <div className="avatar avatar-user">
          {photoUrl ? <img src={photoUrl} alt="" /> : initials(name)}
        </div>
        <div className="comment-input-wrap">
          <input
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={2000}
            placeholder="Escreve um comentário..."
            aria-label="Escreve um comentário"
          />
          <button type="submit" aria-label="Enviar comentário" disabled={!content.trim() || saving}>
            {saving ? '...' : <Send size={16} />}
          </button>
        </div>
      </form>
    </section>
  )
}
