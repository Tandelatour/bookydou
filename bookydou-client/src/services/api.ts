export type CorpsErreurApi = {
  detail?: string
  errors?: Record<string, string[]>
  message?: string
  title?: string
}

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL
  ?? (import.meta.env.DEV ? 'http://localhost:5168/api' : '/api')

export async function lireCorpsJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T
  }
  catch {
    return null
  }
}

export function estCorpsErreurApi(corps: unknown): corps is CorpsErreurApi {
  return typeof corps === 'object' && corps !== null && (
    'message' in corps || 'detail' in corps || 'title' in corps || 'errors' in corps
  )
}

export function extraireMessageErreurApi(
  corpsErreur: CorpsErreurApi | null,
  messageParDefaut: string,
): string {
  return corpsErreur?.message ?? corpsErreur?.detail ?? corpsErreur?.title ?? messageParDefaut
}

export async function envoyerRequeteApiAvecCorps<T>(
  chemin: string,
  init: RequestInit = {},
): Promise<{ response: Response, corps: T | null }> {
  const response = await envoyerRequeteApi(chemin, init)
  const corps = await lireCorpsJson<T>(response)
  return { response, corps }
}

export async function envoyerRequeteApi(
  chemin: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(init.headers)

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  return fetch(`${API_BASE_URL}${chemin}`, {
    ...init,
    credentials: 'include',
    headers,
  })
}
