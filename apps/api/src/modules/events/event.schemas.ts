import { z } from 'zod'

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  startsAt: z.string().datetime({ offset: true }).transform((value) => new Date(value)),
  location: z.string().trim().max(200).nullable().optional(),
  meetingUrl: z.union([z.string().trim().url().max(500), z.literal(''), z.null()]).optional(),
  category: z.string().trim().min(2).max(80),
  status: z.enum(['DRAFT', 'UPCOMING']).default('UPCOMING'),
}).refine((event) => event.startsAt.getTime() > Date.now(), { message: 'A data do evento deve ser futura.', path: ['startsAt'] })

export const eventIdSchema = z.string().uuid()
export const registrationSchema = z.object({ registered: z.boolean() })
export type CreateEventInput = z.infer<typeof createEventSchema>
