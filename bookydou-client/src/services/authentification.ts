import type {
  ConnexionUtilisateurDto,
  UtilisateurConnecteDto,
} from '../dto/utilisateurs/ConnexionUtilisateurDto'
import {
  API_BASE_URL,
  envoyerRequeteApi,
  lireCorpsJson,
  type CorpsErreurApi,
} from './api'

export class ErreurAuthentificationApi extends Error {
  readonly codeStatut: number | null

  constructor(message: string, codeStatut: number | null = null) {
    super(message)
    this.name = 'ErreurAuthentificationApi'
    this.codeStatut = codeStatut
  }
}

function extraireMessageErreur(
  corpsErreur: CorpsErreurApi | null,
  messageParDefaut: string,
): string {
  return corpsErreur?.message ?? corpsErreur?.detail ?? corpsErreur?.title ?? messageParDefaut
}

function estCorpsErreurApi(corps: unknown): corps is CorpsErreurApi {
  return typeof corps === 'object' && corps !== null && (
    'message' in corps || 'detail' in corps || 'title' in corps || 'errors' in corps
  )
}

export async function connecterUtilisateur(
  donnees: ConnexionUtilisateurDto,
): Promise<UtilisateurConnecteDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/auth/connexion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        loginOuEmail: donnees.loginOuEmail,
        motDePasse: donnees.motDePasse,
        seSouvenirDeMoi: donnees.seSouvenirDeMoi,
      }),
    })
  }
  catch {
    throw new ErreurAuthentificationApi('Connexion impossible pour le moment.')
  }

  const corps = await lireCorpsJson<UtilisateurConnecteDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'utilisateurId' in corps) {
    return corps
  }

  if (response.ok) {
    throw new ErreurAuthentificationApi('Connexion impossible pour le moment.', response.status)
  }

  throw new ErreurAuthentificationApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, 'Identifiants incorrects.'),
    response.status,
  )
}

export type FournisseurAuthentificationExterne = 'google' | 'microsoft'

export function construireUrlAuthentificationExterne(
  fournisseur: FournisseurAuthentificationExterne,
  seSouvenirDeMoi: boolean,
  retour: '/connexion' | '/inscription',
) {
  const parametres = new URLSearchParams({
    seSouvenirDeMoi: String(seSouvenirDeMoi),
    retour,
  })

  return `${API_BASE_URL}/auth/externe/${fournisseur}?${parametres.toString()}`
}

export async function deconnecterUtilisateur(): Promise<void> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/auth/deconnexion', {
      method: 'POST',
    })
  }
  catch {
    throw new ErreurAuthentificationApi('Déconnexion impossible pour le moment.')
  }

  if (response.ok || response.status === 401) {
    return
  }

  const corps = await lireCorpsJson<CorpsErreurApi>(response)

  throw new ErreurAuthentificationApi(
    extraireMessageErreur(corps, 'Déconnexion impossible pour le moment.'),
    response.status,
  )
}

export async function recupererUtilisateurCourant(): Promise<UtilisateurConnecteDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/auth/moi')
  }
  catch {
    throw new ErreurAuthentificationApi('Connexion impossible pour le moment.')
  }

  const corps = await lireCorpsJson<UtilisateurConnecteDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'utilisateurId' in corps) {
    return corps
  }

  throw new ErreurAuthentificationApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, 'Connexion requise.'),
    response.status,
  )
}
