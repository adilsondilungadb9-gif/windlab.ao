import type { Request, Response } from 'express'
import { asyncHandler } from '../../middleware/asyncHandler.js'
import { getReadiness } from './health.service.js'
import { getHealth } from './health.service.js'

export function healthController(_req: Request, res: Response) {
  res.status(200).json({ data: getHealth() })
}

export const readinessController = asyncHandler(async (_req, res) => {
  const readiness = await getReadiness()
  res.status(200).json({ data: readiness })
})
