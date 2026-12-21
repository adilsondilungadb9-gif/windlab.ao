import type { Request, Response } from 'express'
import { z } from 'zod'
import { AppError } from '../../lib/AppError.js'
import { createComment, createPost, deletePost, getPost, listComments, listPosts, setPostReaction, setPostSaved, updatePost } from './post.service.js'
import { createCommentSchema, createPostSchema, postIdSchema, setReactionSchema } from './post.schemas.js'

function currentUserId(req: Request) {
  if (!req.auth) throw new AppError(401, 'AUTHENTICATION_REQUIRED', 'Inicia sessão para continuar.')
  return req.auth.user.id
}

export async function listPostsController(req: Request, res: Response) {
  res.status(200).json({ data: { posts: await listPosts(currentUserId(req), req.query.following === 'true', req.query.saved === 'true') } })
}

export async function createPostController(req: Request, res: Response) {
  const parsed = createPostSchema.safeParse(req.body)
  if (!parsed.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Verifica o texto da publicação.', parsed.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })))
  }
  res.status(201).json({ data: { post: await createPost(currentUserId(req), parsed.data) } })
}

export async function setPostReactionController(req: Request, res: Response) {
  const postIdValue = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId
  const parsedId = postIdSchema.safeParse(postIdValue)
  const parsedBody = setReactionSchema.safeParse(req.body)
  if (!parsedId.success || !parsedBody.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'O pedido de reacção não é válido.')
  }
  res.status(200).json({ data: await setPostReaction(currentUserId(req), parsedId.data, parsedBody.data.liked) })
}

function parsedPostId(req: Request) {
  const rawId = Array.isArray(req.params.postId) ? req.params.postId[0] : req.params.postId
  const parsed = postIdSchema.safeParse(rawId)
  if (!parsed.success) throw new AppError(400, 'INVALID_POST_ID', 'O identificador da publicação não é válido.')
  return parsed.data
}

export async function getPostController(req: Request, res: Response) {
  res.json({ data: { post: await getPost(currentUserId(req), parsedPostId(req)) } })
}

export async function updatePostController(req: Request, res: Response) {
  const parsed = createPostSchema.pick({ content: true }).safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Escreve um texto válido para a publicação.')
  res.json({ data: { post: await updatePost(currentUserId(req), parsedPostId(req), parsed.data.content) } })
}

export async function deletePostController(req: Request, res: Response) {
  await deletePost(currentUserId(req), parsedPostId(req))
  res.status(204).end()
}

export async function savePostController(req: Request, res: Response) {
  const parsed = z.object({ saved: z.boolean() }).safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'O pedido não é válido.')
  res.json({ data: await setPostSaved(currentUserId(req), parsedPostId(req), parsed.data.saved) })
}

export async function listCommentsController(req: Request, res: Response) {
  res.status(200).json({ data: { comments: await listComments(parsedPostId(req)) } })
}

export async function createCommentController(req: Request, res: Response) {
  const parsed = createCommentSchema.safeParse(req.body)
  if (!parsed.success) throw new AppError(400, 'VALIDATION_ERROR', 'Escreve um comentário válido.', parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })))
  res.status(201).json({ data: { comment: await createComment(currentUserId(req), parsedPostId(req), parsed.data.content) } })
}
