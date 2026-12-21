import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import { z } from 'zod'
import { fileURLToPath } from 'node:url'
import { Prisma, prisma } from '@windlab/database'
import { env } from '../../config/env.js'

const BCRYPT_ROUNDS = 12
const bootstrapSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,24}$/),
  fullName: z.string().trim().min(2).max(100),
  password: z.string().min(10).refine((value) => !bcrypt.truncates(value)),
})

async function bootstrapAdmin() {
  const parsed = bootstrapSchema.safeParse({
    email: process.env.ADMIN_EMAIL,
    username: process.env.ADMIN_USERNAME,
    fullName: process.env.ADMIN_FULL_NAME,
    password: process.env.ADMIN_PASSWORD,
  })
  if (!parsed.success) {
    console.error('Configura ADMIN_EMAIL, ADMIN_USERNAME, ADMIN_FULL_NAME e ADMIN_PASSWORD no .env. A palavra-passe deve ter pelo menos 10 caracteres.')
    process.exitCode = 1
    return
  }

  const input = parsed.data
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)

  try {
    const account = await prisma.$transaction(async (tx) => {
      const [byUsername, byEmail] = await Promise.all([
        tx.user.findUnique({ where: { username: input.username }, select: { id: true } }),
        tx.user.findUnique({ where: { email: input.email }, select: { id: true } }),
      ])

      if (byUsername && byEmail && byUsername.id !== byEmail.id) {
        throw new Error('O username e o email configurados pertencem a contas diferentes. Nenhuma conta foi alterada.')
      }

      const existing = byUsername ?? byEmail
      if (existing) {
        const user = await tx.user.update({
          where: { id: existing.id },
          data: { email: input.email, username: input.username, passwordHash, role: 'ADMIN', isActive: true },
          select: { id: true, username: true },
        })
        await tx.profile.upsert({
          where: { userId: user.id },
          create: { userId: user.id, fullName: input.fullName, professionalArea: 'Administração WindLab', experienceLevel: 'PROFESSIONAL' },
          update: { fullName: input.fullName, professionalArea: 'Administração WindLab', experienceLevel: 'PROFESSIONAL' },
        })
        await tx.session.deleteMany({ where: { userId: user.id } })
        return user
      }

      return tx.user.create({
        data: {
          email: input.email,
          username: input.username,
          passwordHash,
          role: 'ADMIN',
          profile: { create: { fullName: input.fullName, professionalArea: 'Administração WindLab', experienceLevel: 'PROFESSIONAL' } },
        },
        select: { id: true, username: true },
      })
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })

    console.info(`Conta administrativa pronta: @${account.username}. A palavra-passe foi guardada com hash; termina a sessão e inicia novamente.`)
    console.info('Remove ADMIN_EMAIL, ADMIN_USERNAME, ADMIN_FULL_NAME e ADMIN_PASSWORD do .env depois deste uso.')
  } catch (error) {
    const message = error instanceof Error && !('code' in error) ? error.message : 'Não foi possível configurar a conta ADMIN. Confirma se o Docker e a base de dados estão activos.'
    console.error(message)
    process.exitCode = 1
  } finally {
    await prisma.$disconnect()
  }
}

dotenv.config({ path: fileURLToPath(new URL('../../../../../.env', import.meta.url)), override: true })
void env
void bootstrapAdmin()
