import { z } from 'zod'

const eventFields = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  startsAt: z.string().datetime({ offset: true }).transform((value) => new Date(value)),
  flyerData: z.string().max(3_000_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/).optional(),
  maxAttendees: z.number().int().min(1).max(100_000).nullable().optional(),
  isPaid: z.boolean().default(false),
  priceKz: z.number().int().min(1).max(2_000_000_000).nullable().optional(),
  paymentExpress: z.string().trim().max(40).nullable().optional(),
  paymentIban: z.string().trim().max(80).nullable().optional(),
  location: z.string().trim().max(200).nullable().optional(),
  meetingUrl: z.union([z.string().trim().url().max(500), z.literal(''), z.null()]).optional(),
  category: z.string().trim().min(2).max(80),
  status: z.enum(['DRAFT', 'UPCOMING']).default('UPCOMING'),
})
const validPrice = (event: z.infer<typeof eventFields>) => event.isPaid ? event.priceKz !== undefined && event.priceKz !== null : event.priceKz === undefined || event.priceKz === null
const priceMessage = {
    message: 'Indica o preço em Kz para um evento pago ou remove-o para um evento gratuito.', path: ['priceKz'],
}
export const createEventSchema = eventFields
  .refine((event) => event.startsAt.getTime() > Date.now(), { message: 'A data do evento deve ser futura.', path: ['startsAt'] })
  .refine(validPrice, priceMessage)
  .refine((event) => !event.isPaid || Boolean(event.paymentExpress || event.paymentIban), {
    message: 'Indica um número Express ou IBAN para a actividade paga.', path: ['paymentExpress'],
  })

export const eventIdSchema = z.string().uuid()
export const updateEventSchema = eventFields.extend({ removeFlyer: z.boolean().optional() }).refine(validPrice, priceMessage)
  .refine((event) => !event.isPaid || Boolean(event.paymentExpress || event.paymentIban), {
    message: 'Indica um número Express ou IBAN para a actividade paga.', path: ['paymentExpress'],
  })
export const registrationSchema = z.object({
  registered: z.boolean(),
  fullName: z.string().trim().min(2).max(160).optional(),
  email: z.string().trim().email().max(254).optional(),
  phone: z.string().trim().max(40).optional(),
  notes: z.string().trim().max(1000).optional(),
}).refine((value) => !value.registered || Boolean(value.fullName && value.email), {
  message: 'Indica o nome e o email para a inscrição.',
})
export type CreateEventInput = z.infer<typeof createEventSchema>
