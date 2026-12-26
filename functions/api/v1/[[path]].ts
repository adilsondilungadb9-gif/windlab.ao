interface WindLabFunctionContext {
  request: Request
  env: { API_ORIGIN?: string }
}

export async function onRequest({ request, env }: WindLabFunctionContext) {
  if (!env.API_ORIGIN) {
    return Response.json({ error: { code: 'API_NOT_CONFIGURED', message: 'A API ainda não está configurada.' } }, { status: 503 })
  }

  let target: URL
  try {
    target = new URL(env.API_ORIGIN)
    if (target.protocol !== 'https:') throw new Error('HTTPS is required')
  } catch {
    return Response.json({ error: { code: 'API_NOT_CONFIGURED', message: 'O endereço da API não é válido.' } }, { status: 503 })
  }

  const incoming = new URL(request.url)
  target.pathname = incoming.pathname
  target.search = incoming.search
  return fetch(new Request(target, request))
}
