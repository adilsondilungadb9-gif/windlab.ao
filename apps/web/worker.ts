interface WindLabWorkerEnv {
  API_ORIGIN?: string
  ASSETS: {
    fetch(request: Request): Promise<Response>
  }
}

function configurationError(message: string) {
  return Response.json(
    { error: { code: 'API_NOT_CONFIGURED', message } },
    { status: 503 },
  )
}

export default {
  async fetch(request: Request, env: WindLabWorkerEnv): Promise<Response> {
    const incoming = new URL(request.url)
    const isApiRequest = incoming.pathname === '/api/v1' || incoming.pathname.startsWith('/api/v1/')

    if (!isApiRequest) return env.ASSETS.fetch(request)
    if (!env.API_ORIGIN) return configurationError('A API ainda não está configurada.')

    let origin: URL
    try {
      origin = new URL(env.API_ORIGIN)
      if (origin.protocol !== 'https:') throw new Error('HTTPS is required')
    } catch {
      return configurationError('O endereço da API não é válido.')
    }

    origin.pathname = incoming.pathname
    origin.search = incoming.search
    origin.hash = ''

    return fetch(new Request(origin, request))
  },
}
