import { z } from 'zod'
import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'

dotenv.config({ path: process.env.ENV_FILE ?? fileURLToPath(new URL('../../../../.env', import.meta.url)) })

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  WEB_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1).default('postgresql://windlab:windlab_dev@127.0.0.1:5432/windlab?schema=public'),
  SESSION_COOKIE_NAME: z.string().min(1).default('windlab_session'),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
})

const result = schema.safeParse(process.env)

if (!result.success) {
  console.error('Invalid environment configuration:', result.error.flatten().fieldErrors)
  process.exit(1)
}

export const env = result.data
process.env.DATABASE_URL ??= env.DATABASE_URL
