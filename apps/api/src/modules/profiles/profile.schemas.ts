import { z } from 'zod'

const optionalText = (max: number) => z.string().trim().max(max).nullable().optional()
const optionalUrl = z.union([z.string().trim().url().max(500), z.literal(''), z.null()]).optional()
const optionalContactEmail = z.union([z.string().trim().email().max(254), z.literal(''), z.null()]).optional()

export const updateProfileSchema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,24}$/).optional(),
  fullName: z.string().trim().min(2).max(100).optional(),
  bio: optionalText(500),
  photoUrl: optionalUrl,
  professionalArea: z.string().trim().min(2).max(80).nullable().optional(),
  experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL']).nullable().optional(),
  location: optionalText(100),
  contactEmail: optionalContactEmail,
  websiteUrl: optionalUrl,
  githubUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  instagramUrl: optionalUrl,
  skills: z.array(z.string().trim().min(1).max(40)).max(20).transform((items) => {
    const names = items.map((item) => item.toLowerCase())
    return [...new Set(names)]
  }).optional(),
}).refine((input) => Object.keys(input).length > 0, 'Indica pelo menos um campo para actualizar.')

export const profilePhotoUploadSchema = z.object({
  photoData: z.string().max(490_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/, 'Escolhe uma fotografia JPEG válida.'),
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>
