import i18n from './i18n'
import { invaliderCacheRequetesApi, recupererReponseMemorisee, synchroniserCompteCache } from './cacheRequetesApi'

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
  // Le titre d'une erreur de validation est générique et en anglais : le message du champ est plus utile.
  const messageChamp = Object.values(corpsErreur?.errors ?? {}).flat()[0]
  return corpsErreur?.message ?? corpsErreur?.detail ?? messageChamp ?? corpsErreur?.title ?? messageParDefaut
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

  // Au lancement, la vue peut s'afficher avant que Firebase ait restauré la connexion :
  // la requête attend ce rétablissement pour partir avec le bon jeton.
  await authentificationFirebase.authStateReady()
  const compte = authentificationFirebase.currentUser
  synchroniserCompteCache(compte)
  const jeton = await compte?.getIdToken()
  if (compte !== authentificationFirebase.currentUser) {
    throw new Error(i18n.t('session.accountChanged'))
  }
  if (jeton) {
    headers.set('Authorization', `Bearer ${jeton}`)
  }

  const charger = () => fetch(`${API_BASE_URL}${chemin}`, {
    ...init,
    headers,
  })
  const methode = (init.method ?? 'GET').toUpperCase()
  if (methode !== 'GET' && methode !== 'HEAD') {
    invaliderCacheRequetesApi()
    try { return await charger() }
    finally { invaliderCacheRequetesApi() }
  }
  const lectureMemorisable = /^\/(collections(?:\/(?:\d+|defaut))?|livres\/\d+)$/.test(chemin)
  if (compte && methode === 'GET' && lectureMemorisable && !init.signal && !init.cache && !init.headers) {
    return recupererReponseMemorisee(chemin, charger)
  }
  return charger()
}
import { authentificationFirebase } from './firebase'
