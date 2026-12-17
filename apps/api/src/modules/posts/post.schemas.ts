import { z } from 'zod'

export const createPostSchema = z.object({
  content: z.string().trim().min(1, 'Escreve algo antes de publicar.').max(5000),
  category: z.enum(['DISCUSSION', 'QUESTION', 'KNOWLEDGE', 'ACHIEVEMENT', 'PROJECT', 'TECH_NEWS']).default('DISCUSSION'),
})

export const postIdSchema = z.string().uuid()

export const setReactionSchema = z.object({ liked: z.boolean() })
export const createCommentSchema = z.object({ content: z.string().trim().min(1).max(2000) })

export type CreatePostInput = z.infer<typeof createPostSchema>
