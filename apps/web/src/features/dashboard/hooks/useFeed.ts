import { useEffect, useState } from 'react'
import { apiRequest } from '../../../services/apiClient'
import type { Post } from '../dashboard.types'

export function useFeed() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [publishing, setPublishing] = useState(false)

  useEffect(() => {
    let active = true
    apiRequest<{ posts: Post[] }>('/posts')
      .then(({ data }) => { if (active) setPosts(data.posts) })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o feed.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const toggleLike = async (post: Post) => {
    const liked = !post.likedByMe
    setPosts((current) => current.map((item) => item.id === post.id
      ? { ...item, likedByMe: liked, likesCount: item.likesCount + (liked ? 1 : -1) }
      : item))
    try {
      const { data } = await apiRequest<{ postId: string; likedByMe: boolean; likesCount: number }>(`/posts/${post.id}/reaction`, {
        method: 'PUT', body: JSON.stringify({ liked }),
      })
      setPosts((current) => current.map((item) => item.id === post.id ? { ...item, ...data } : item))
    } catch {
      setPosts((current) => current.map((item) => item.id === post.id
        ? { ...item, likedByMe: post.likedByMe, likesCount: post.likesCount }
        : item))
      setError('Não foi possível guardar a reacção. Tenta novamente.')
    }
  }

  const publish = async (content: string) => {
    if (!content.trim()) return false
    setPublishing(true)
    setError('')
    try {
      const { data } = await apiRequest<{ post: Post }>('/posts', {
        method: 'POST', body: JSON.stringify({ content: content.trim(), category: 'DISCUSSION' }),
      })
      setPosts((current) => [data.post, ...current])
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível publicar. Tenta novamente.')
      return false
    } finally { setPublishing(false) }
  }

  const addCommentCount = (postId: string) => {
    setPosts((current) => current.map((post) => post.id === postId ? { ...post, commentsCount: post.commentsCount + 1 } : post))
  }

  return { posts, loading, error, publishing, publish, toggleLike, addCommentCount }
}
