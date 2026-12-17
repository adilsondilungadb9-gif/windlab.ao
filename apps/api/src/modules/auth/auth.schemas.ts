import { z } from 'zod'
import bcrypt from 'bcryptjs'

const passwordSchema = z.string({ error: 'A palavra-passe é obrigatória.' })
  .min(10, 'A palavra-passe deve ter pelo menos 10 caracteres.')
  .refine((value) => !bcrypt.truncates(value), 'A palavra-passe excede o limite suportado.')

export const registerSchema = z.object({
  fullName: z.string({ error: 'O nome completo é obrigatório.' }).trim().min(2, 'O nome deve ter pelo menos 2 caracteres.').max(100, 'O nome não pode ultrapassar 100 caracteres.'),
  username: z.string({ error: 'O nome de utilizador é obrigatório.' }).trim().toLowerCase().regex(/^[a-z0-9._]{3,24}$/, 'Usa 3 a 24 letras, números, pontos ou underscores.'),
  email: z.string({ error: 'O email é obrigatório.' }).trim().toLowerCase().email('Indica um email válido.').max(254),
  password: passwordSchema,
  professionalArea: z.string({ error: 'A área de interesse é obrigatória.' }).trim().min(2).max(80),
  experienceLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'PROFESSIONAL'], { error: 'Selecciona o teu nível de experiência.' }),
})

export const loginSchema = z.object({
  identifier: z.string({ error: 'Indica o teu email ou nome de utilizador.' }).trim().toLowerCase().min(3).max(254).refine((value) => {
    return value.includes('@')
      ? z.email().safeParse(value).success
      : /^[a-z0-9._]{3,24}$/.test(value)
  }, 'Indica um email ou nome de utilizador válido.'),
  password: z.string({ error: 'A palavra-passe é obrigatória.' }).min(1).refine((value) => !bcrypt.truncates(value), 'Credenciais inválidas.'),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
