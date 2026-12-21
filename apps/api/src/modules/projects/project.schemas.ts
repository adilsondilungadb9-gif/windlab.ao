import { z } from 'zod'

export const createProjectSchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(5000),
  coverData: z.string().max(3_000_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/).optional(),
  category: z.string().trim().min(2).max(80),
  status: z.enum(['IDEA', 'IN_PROGRESS', 'PAUSED', 'COMPLETED']).default('IDEA'),
  collaboratorsWanted: z.number().int().min(0).max(30).default(0),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
})

export const createCollaborationRequestSchema = z.object({
  message: z.string().trim().min(10).max(1000),
})

export const collaborationRequestStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED']),
})

export const projectIdSchema = z.string().uuid()
export const collaborationRequestIdSchema = z.string().uuid()

export type CreateProjectInput = z.infer<typeof createProjectSchema>
