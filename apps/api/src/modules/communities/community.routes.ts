import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { prisma } from '@windlab/database'
import { AppError } from '../../lib/AppError.js'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { originGuard } from '../../middleware/originGuard.js'
import { requireAuth } from '../auth/auth.middleware.js'

const communityInput = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(2000),
})

type CommunitySpace = {
  id: string
  name: string
  description: string
  createdAt: Date
  updatedAt: Date
}

export const communityRoutes = Router()
communityRoutes.use(requireAuth)

communityRoutes.get('/', asyncHandler(async (_req, res) => {
  const communities = await prisma.$queryRaw<CommunitySpace[]>`
    SELECT "id", "name", "description", "createdAt", "updatedAt"
    FROM "CommunitySpace" ORDER BY "createdAt" DESC
  `
  res.json({ data: { communities } })
}))

communityRoutes.post('/', originGuard, asyncHandler(async (req, res) => {
  if (req.auth?.user.role !== 'ADMIN') throw new AppError(403, 'ADMIN_REQUIRED', 'Só um administrador pode criar comunidades.')
  const input = communityInput.safeParse(req.body)
  if (!input.success) throw new AppError(400, 'VALIDATION_ERROR', 'Indica um nome e uma descrição válidos.')
  const [community] = await prisma.$queryRaw<CommunitySpace[]>`
    INSERT INTO "CommunitySpace" ("id", "name", "description", "updatedAt")
    VALUES (${randomUUID()}::uuid, ${input.data.name}, ${input.data.description}, CURRENT_TIMESTAMP)
    ON CONFLICT ("name") DO NOTHING
    RETURNING "id", "name", "description", "createdAt", "updatedAt"
  `
  if (!community) throw new AppError(409, 'COMMUNITY_EXISTS', 'Já existe uma comunidade com este nome.')
  res.status(201).json({ data: { community } })
}))
