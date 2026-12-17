import type { AuthUser } from '@windlab/shared'

declare global {
  namespace Express {
    interface Request {
      auth?: { sessionId: string; user: AuthUser }
    }
  }
}

export {}
