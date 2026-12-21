import { cachedRead, invalidateAfterWrite } from '../../lib/memory-cache.js'
import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { createNotification } from '../notifications/notification.service.js'
import type { CreatePostInput } from './post.schemas.js'

const postInclude = (userId: string) => ({
  author: { select: { username: true, profile: { select: { fullName: true, professionalArea: true, photoUrl: true } } } },
  _count: { select: { reactions: true, comments: true } },
  reactions: { where: { userId }, select: { userId: true }, take: 1 },
  savedBy: { where: { userId }, select: { userId: true }, take: 1 },
}) satisfies Prisma.PostInclude

function serializePost(post: Prisma.PostGetPayload<{ include: ReturnType<typeof postInclude> }>) {
  return {
    id: post.id,
    category: post.category,
    content: post.content,
    createdAt: post.createdAt.toISOString(),
    author: {
      username: post.author.username,
      fullName: post.author.profile?.fullName ?? post.author.username,
      professionalArea: post.author.profile?.professionalArea ?? null,
      photoUrl: post.author.profile?.photoUrl ?? null,
    },
    likesCount: post._count.reactions,
    commentsCount: post._count.comments,
    likedByMe: post.reactions.length > 0,
    savedByMe: post.savedBy.length > 0,
  }
}

async function loadListPosts(userId: string, followingOnly = false, savedOnly = false) {
  const posts = await prisma.post.findMany({
    where: { author: { isActive: true, ...(followingOnly ? { followers: { some: { followerId: userId } } } : {}) }, ...(savedOnly ? { savedBy: { some: { userId } } } : {}) },
    include: postInclude(userId),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
  })
  return posts.map(serializePost)
}

export async function getPost(userId: string, postId: string) {
  const post = await prisma.post.findFirst({ where: { id: postId, author: { isActive: true } }, include: postInclude(userId) })
  if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Esta publicação já não está disponível.')
  return serializePost(post)
}

async function writeUpdatePost(userId: string, postId: string, content: string) {
  const result = await prisma.post.updateMany({ where: { id: postId, authorId: userId }, data: { content } })
  if (!result.count) throw new AppError(404, 'POST_NOT_FOUND', 'Não foi possível encontrar esta publicação na tua conta.')
  return getPost(userId, postId)
}

async function writeDeletePost(userId: string, postId: string) {
  const result = await prisma.post.deleteMany({ where: { id: postId, authorId: userId } })
  if (!result.count) throw new AppError(404, 'POST_NOT_FOUND', 'Não foi possível encontrar esta publicação na tua conta.')
}

async function writeSetPostSaved(userId: string, postId: string, saved: boolean) {
  await prisma.$transaction(async (tx) => {
    const post = await tx.post.findFirst({ where: { id: postId, author: { isActive: true } }, select: { id: true } })
    if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Esta publicação já não está disponível.')
    if (saved) await tx.savedPost.upsert({ where: { userId_postId: { userId, postId } }, create: { userId, postId }, update: {} })
    else await tx.savedPost.deleteMany({ where: { userId, postId } })
  })
  return { postId, savedByMe: saved }
}

async function writeCreatePost(userId: string, input: CreatePostInput) {
  const post = await prisma.post.create({
    data: { authorId: userId, category: input.category, content: input.content },
    include: postInclude(userId),
  })
  return serializePost(post)
}

async function writeSetPostReaction(userId: string, postId: string, liked: boolean) {
  await prisma.$transaction(async (tx) => {
    const post = await tx.post.findUnique({ where: { id: postId }, select: { id: true, authorId: true } })
    if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Esta publicação já não está disponível.')
    const existing = await tx.reaction.findUnique({ where: { userId_postId: { userId, postId } }, select: { id: true } })
    if (liked) {
      if (!existing) {
        await tx.reaction.create({ data: { userId, postId } })
        if (post.authorId !== userId) {
          const actor = await tx.user.findUnique({ where: { id: userId }, select: { username: true, profile: { select: { fullName: true } } } })
          await createNotification(tx, { userId: post.authorId, title: 'Nova reacção', body: `${actor?.profile?.fullName ?? actor?.username ?? 'Um membro'} gostou da tua publicação.` })
        }
      }
    } else {
      await tx.reaction.deleteMany({ where: { userId, postId } })
    }
  })

  const [likesCount, reaction] = await Promise.all([
    prisma.reaction.count({ where: { postId } }),
    prisma.reaction.findUnique({ where: { userId_postId: { userId, postId } }, select: { userId: true } }),
  ])
  return { postId, likesCount, likedByMe: Boolean(reaction) }
}

function commentInclude() {
  return { author: { select: { username: true, profile: { select: { fullName: true, photoUrl: true, professionalArea: true } } } } } satisfies Prisma.CommentInclude
}

function serializeComment(comment: Prisma.CommentGetPayload<{ include: ReturnType<typeof commentInclude> }>) {
  return {
    id: comment.id,
    postId: comment.postId,
    content: comment.content,
    createdAt: comment.createdAt.toISOString(),
    author: {
      username: comment.author.username,
      fullName: comment.author.profile?.fullName ?? comment.author.username,
      photoUrl: comment.author.profile?.photoUrl ?? null,
      professionalArea: comment.author.profile?.professionalArea ?? null,
    },
  }
}

async function loadListComments(postId: string) {
  const post = await prisma.post.findUnique({ where: { id: postId }, select: { id: true } })
  if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Esta publicação já não está disponível.')
  const comments = await prisma.comment.findMany({
    where: { postId, author: { isActive: true } },
    include: commentInclude(),
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: 100,
  })
  return comments.map(serializeComment)
}

async function writeCreateComment(userId: string, postId: string, content: string) {
  return prisma.$transaction(async (tx) => {
    const post = await tx.post.findUnique({ where: { id: postId }, select: { id: true, authorId: true } })
    if (!post) throw new AppError(404, 'POST_NOT_FOUND', 'Esta publicação já não está disponível.')
    const comment = await tx.comment.create({
      data: { postId, authorId: userId, content },
      include: commentInclude(),
    })
    if (post.authorId !== userId) {
      await createNotification(tx, { userId: post.authorId, title: 'Novo comentário', body: `${comment.author.profile?.fullName ?? comment.author.username} comentou a tua publicação.` })
    }
    return serializeComment(comment)
  })
}

export const listPosts = cachedRead(loadListPosts, 5000, 500, "feed")
export const listComments = cachedRead(loadListComments, 10000, 250, "comments")
export const updatePost = invalidateAfterWrite(writeUpdatePost, "feed", "comments", "profiles", "admin")
export const deletePost = invalidateAfterWrite(writeDeletePost, "feed", "comments", "profiles", "admin")
export const setPostSaved = invalidateAfterWrite(writeSetPostSaved, "feed", "comments", "profiles", "admin")
export const createPost = invalidateAfterWrite(writeCreatePost, "feed", "comments", "profiles", "admin")
export const setPostReaction = invalidateAfterWrite(writeSetPostReaction, "feed", "comments", "profiles", "admin")
export const createComment = invalidateAfterWrite(writeCreateComment, "feed", "comments", "profiles", "admin")
