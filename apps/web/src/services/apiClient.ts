import type { ApiError, ApiSuccess } from '@windlab/shared'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1'

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message)
    this.name = 'ApiRequestError'
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<ApiSuccess<T>> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      ...init,
      credentials: 'same-origin',
      headers,
    })
  } catch (cause) {
    if (import.meta.env.DEV) console.error('WindLab API connection failed:', cause)
    throw new ApiRequestError(
      import.meta.env.DEV
        ? 'A API não respondeu. Mantém “npm run dev” activo e confirma que o PostgreSQL está iniciado.'
        : 'Não foi possível comunicar com o servidor. Tenta novamente.',
      0,
      'API_UNAVAILABLE',
    )
  }

  const payload = await response.json().catch(() => null) as ApiSuccess<T> | ApiError | null

  if (!response.ok) {
    const error = payload && 'error' in payload ? payload.error : undefined
    throw new ApiRequestError(
      error?.message ?? (response.status >= 500
        ? 'O servidor não conseguiu concluir o pedido. Confirma se a API e a base de dados configurada estão acessíveis e tenta novamente.'
        : 'Não foi possível concluir o pedido.'),
      response.status,
      error?.code ?? 'REQUEST_FAILED',
      error?.details,
    )
  }

  return payload as ApiSuccess<T>
}
