import { useEffect, useState } from 'react'
import { apiRequest } from '../../../services/apiClient'
import type { Post } from '../dashboard.types'

export function useFeed(savedOnly = false) {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [publishing, setPublishing] = useState(false)
  const [followingOnly, setFollowingOnly] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true); setError('')
    const query = savedOnly ? '?saved=true' : followingOnly ? '?following=true' : ''
    const sharedId = !savedOnly ? new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('post') : null
    apiRequest<{ posts: Post[] }>('/posts' + query)
      .then(async ({ data }) => {
        let items = data.posts
        if (sharedId && !items.some((post) => post.id === sharedId)) {
          try {
            const { data: shared } = await apiRequest<{ post: Post }>('/posts/' + encodeURIComponent(sharedId))
            items = [shared.post, ...items]
          } catch { if (active) setError('A publicação partilhada já não está disponível.') }
        }
        if (active) setPosts(items)
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar o feed.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [followingOnly, savedOnly])

  const editPost = async (id: string, content: string) => {
    const { data } = await apiRequest<{ post: Post }>('/posts/' + id, {
      method: 'PATCH', body: JSON.stringify({ content }),
    })
    setPosts((current) => current.map((post) => post.id === id ? data.post : post))
  }

  const deletePost = async (id: string) => {
    await apiRequest('/posts/' + id, { method: 'DELETE' })
    setPosts((current) => current.filter((post) => post.id !== id))
  }

  const savePost = async (id: string, saved: boolean) => {
    const { data } = await apiRequest<{ savedByMe: boolean }>('/posts/' + id + '/saved', {
      method: 'PUT', body: JSON.stringify({ saved }),
    })
    setPosts((current) => savedOnly && !data.savedByMe
      ? current.filter((post) => post.id !== id)
      : current.map((post) => post.id === id ? { ...post, savedByMe: data.savedByMe } : post))
  }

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
      if (!followingOnly) setPosts((current) => [data.post, ...current])
      return true
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível publicar. Tenta novamente.')
      return false
    } finally { setPublishing(false) }
  }

  const addCommentCount = (postId: string) => {
    setPosts((current) => current.map((post) => post.id === postId ? { ...post, commentsCount: post.commentsCount + 1 } : post))
  }

  return { posts, loading, error, publishing, publish, toggleLike, addCommentCount, followingOnly, setFollowingOnly, editPost, deletePost, savePost }
}
