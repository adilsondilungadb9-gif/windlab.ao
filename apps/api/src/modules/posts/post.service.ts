import { Prisma, prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { createNotification } from '../notifications/notification.service.js'
import type { CreatePostInput } from './post.schemas.js'

const postInclude = (userId: string) => ({
  author: { select: { username: true, profile: { select: { fullName: true, professionalArea: true, photoUrl: true } } } },
  _count: { select: { reactions: true, comments: true } },
  reactions: { where: { userId }, select: { userId: true }, take: 1 },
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
  }
}

export async function listPosts(userId: string) {
  const posts = await prisma.post.findMany({
    where: { author: { isActive: true } },
    include: postInclude(userId),
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 50,
  })
  return posts.map(serializePost)
}

export async function createPost(userId: string, input: CreatePostInput) {
  const post = await prisma.post.create({
    data: { authorId: userId, category: input.category, content: input.content },
    include: postInclude(userId),
  })
  return serializePost(post)
}

export async function setPostReaction(userId: string, postId: string, liked: boolean) {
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

export async function listComments(postId: string) {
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

export async function createComment(userId: string, postId: string, content: string) {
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
