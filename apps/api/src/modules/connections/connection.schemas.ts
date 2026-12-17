import { z } from 'zod'

export const connectionUsernameSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,24}$/)
export const connectionIdSchema = z.string().uuid()
export const connectionDecisionSchema = z.object({ status: z.enum(['ACCEPTED', 'REJECTED']) })
