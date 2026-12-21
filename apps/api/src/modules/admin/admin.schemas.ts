import { z } from 'zod'

export const adminUserIdSchema = z.string().uuid()
export const adminUserUpdateSchema = z.object({
  role: z.enum(['MEMBER', 'MODERATOR', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
}).refine((value) => value.role !== undefined || value.isActive !== undefined, 'Indica o papel ou o estado da conta.')

