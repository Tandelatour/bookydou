import type {
  ConnexionUtilisateurDto,
  UtilisateurConnecteDto,
} from '../dto/utilisateurs/ConnexionUtilisateurDto'
import type {
  InscriptionUtilisateurDto,
  UtilisateurDto,
} from '../dto/utilisateurs/InscriptionUtilisateurDto'

type CorpsErreurApi = {
  detail?: string
  errors?: Record<string, string[]>
  message?: string
  title?: string
}

type ChampInscription = keyof InscriptionUtilisateurDto
type ErreursParChamp = Partial<Record<ChampInscription, string>>

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5168'

export class ErreurInscriptionApi extends Error {
  readonly erreursParChamp: ErreursParChamp

  constructor(message: string, erreursParChamp: ErreursParChamp = {}) {
    super(message)
    this.name = 'ErreurInscriptionApi'
    this.erreursParChamp = erreursParChamp
  }
}

export class ErreurConnexionApi extends Error {}

function mapperNomChampApi(nomChamp: string): ChampInscription | null {
  switch (nomChamp.toLowerCase()) {
    case 'email':
      return 'email'
    case 'login':
      return 'login'
    case 'motdepasse':
      return 'motDePasse'
    case 'confirmermotdepasse':
      return 'confirmerMotDePasse'
    default:
      return null
  }
}

async function lireCorpsJson<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T
  }
  catch {
    return null
  }
}

function extraireErreursParChamp(corpsErreur: CorpsErreurApi | null): ErreursParChamp {
  const erreursParChamp: ErreursParChamp = {}

  if (!corpsErreur?.errors) {
    return erreursParChamp
  }

  for (const [nomChamp, messages] of Object.entries(corpsErreur.errors)) {
    const champ = mapperNomChampApi(nomChamp)

    if (!champ || messages.length === 0) {
      continue
    }

    erreursParChamp[champ] = messages[0]
  }

  return erreursParChamp
}

export async function inscrireUtilisateur(
  donnees: InscriptionUtilisateurDto,
): Promise<void> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/utilisateurs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: donnees.email,
        login: donnees.login,
        motDePasse: donnees.motDePasse,
        confirmerMotDePasse: donnees.confirmerMotDePasse,
      }),
    })
  }
  catch {
    throw new ErreurInscriptionApi(
      "Impossible de joindre l'API pour le moment. Verifie que le back Bookydou est lance.",
    )
  }

  const corps = await lireCorpsJson<CorpsErreurApi>(response)

  if (response.ok) {
    return
  }

  const erreursParChamp = extraireErreursParChamp(corps)
  const messageErreur =
    corps?.message ??
    corps?.detail ??
    corps?.title ??
    "L'inscription n'a pas pu etre finalisee."

  throw new ErreurInscriptionApi(messageErreur, erreursParChamp)
}

export async function connecterUtilisateur(
  donnees: ConnexionUtilisateurDto,
): Promise<UtilisateurConnecteDto> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/utilisateurs/connexion`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        loginOuEmail: donnees.loginOuEmail,
        motDePasse: donnees.motDePasse,
      }),
    })
  }
  catch {
    throw new ErreurConnexionApi("Connexion impossible pour le moment.")
  }

  const corps = await lireCorpsJson<UtilisateurConnecteDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'utilisateurId' in corps) {
    return corps
  }

  if (response.ok) {
    throw new ErreurConnexionApi("Connexion impossible pour le moment.")
  }

  throw new ErreurConnexionApi(
    corps && 'message' in corps ? corps.message ?? "Identifiants incorrects." : "Identifiants incorrects.",
  )
}

export async function listerUtilisateurs(): Promise<UtilisateurDto[]> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/utilisateurs`, {
      headers: {
        Accept: 'application/json',
      },
    })
  }
  catch {
    throw new ErreurConnexionApi("Impossible d'afficher la liste.")
  }

  const corps = await lireCorpsJson<UtilisateurDto[] | CorpsErreurApi>(response)

  if (response.ok && Array.isArray(corps)) {
    return corps
  }

  if (response.ok) {
    return []
  }

  throw new ErreurConnexionApi(
    corps && !Array.isArray(corps)
      ? corps.message ?? "Impossible d'afficher la liste."
      : "Impossible d'afficher la liste.",
  )
}
