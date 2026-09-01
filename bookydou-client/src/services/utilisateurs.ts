import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'
import type { UtilisateurSuggestionDto } from '../dto/utilisateurs/UtilisateurSuggestionDto'
import type { InscriptionUtilisateurDto } from '../dto/utilisateurs/InscriptionUtilisateurDto'
import type {
  ChangerMotDePasseUtilisateurDto,
  ModifierUtilisateurDto,
  UtilisateurDto,
} from '../dto/utilisateurs/ProfilUtilisateurDto'
import {
  envoyerRequeteApi,
  lireCorpsJson,
  type CorpsErreurApi,
} from './api'

type ChampInscription = keyof InscriptionUtilisateurDto
type ChampProfil = keyof ModifierUtilisateurDto
type ChampMotDePasse = keyof ChangerMotDePasseUtilisateurDto
type ChampImageProfil = 'imageProfil'
type ErreursParChamp<T extends string> = Partial<Record<T, string>>

export class ErreurInscriptionApi extends Error {
  readonly erreursParChamp: ErreursParChamp<ChampInscription>

  constructor(message: string, erreursParChamp: ErreursParChamp<ChampInscription> = {}) {
    super(message)
    this.name = 'ErreurInscriptionApi'
    this.erreursParChamp = erreursParChamp
  }
}

export class ErreurUtilisateursApi extends Error {
  readonly codeStatut: number | null
  readonly erreursParChamp: ErreursParChamp<ChampProfil | ChampMotDePasse | ChampImageProfil>

  constructor(
    message: string,
    codeStatut: number | null = null,
    erreursParChamp: ErreursParChamp<ChampProfil | ChampMotDePasse | ChampImageProfil> = {},
  ) {
    super(message)
    this.name = 'ErreurUtilisateursApi'
    this.codeStatut = codeStatut
    this.erreursParChamp = erreursParChamp
  }
}

export async function rechercherSuggestionsUtilisateurs(
  prefixe: string,
  collectionId: number,
): Promise<UtilisateurSuggestionDto[]> {
  let response: Response

  try {
    response = await envoyerRequeteApi(
      `/utilisateurs/suggestions?prefixe=${encodeURIComponent(prefixe)}&collectionId=${collectionId}`,
    )
  }
  catch {
    throw new ErreurUtilisateursApi('Impossible de rechercher les utilisateurs.')
  }

  const corps = await lireCorpsJson<UtilisateurSuggestionDto[] | CorpsErreurApi>(response)
  if (response.ok && Array.isArray(corps)) {
    return corps
  }

  throw new ErreurUtilisateursApi(
    extraireMessageErreur(
      Array.isArray(corps) ? null : corps,
      'Impossible de rechercher les utilisateurs.',
    ),
    response.status,
  )
}

function mapperNomChampApi(
  nomChamp: string,
): ChampInscription | ChampProfil | ChampMotDePasse | ChampImageProfil | null {
  switch (nomChamp.toLowerCase()) {
    case 'email':
      return 'email'
    case 'login':
      return 'login'
    case 'motdepasse':
      return 'motDePasse'
    case 'confirmermotdepasse':
      return 'confirmerMotDePasse'
    case 'motdepasseactuel':
      return 'motDePasseActuel'
    case 'nouveaumotdepasse':
      return 'nouveauMotDePasse'
    case 'confirmernouveaumotdepasse':
      return 'confirmerNouveauMotDePasse'
    case 'nom':
      return 'nom'
    case 'prenom':
      return 'prenom'
    case 'imageprofil':
      return 'imageProfil'
    default:
      return null
  }
}

function extraireErreursParChamp<T extends string>(
  corpsErreur: CorpsErreurApi | null,
): ErreursParChamp<T> {
  const erreursParChamp: Partial<Record<T, string>> = {}

  if (!corpsErreur?.errors) {
    return erreursParChamp
  }

  for (const [nomChamp, messages] of Object.entries(corpsErreur.errors)) {
    const champ = mapperNomChampApi(nomChamp) as T | null

    if (!champ || messages.length === 0) {
      continue
    }

    erreursParChamp[champ] = messages[0]
  }

  return erreursParChamp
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

export async function inscrireUtilisateur(
  donnees: InscriptionUtilisateurDto,
): Promise<UtilisateurConnecteDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/utilisateurs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurInscriptionApi("Impossible de joindre le service pour le moment.")
  }

  const corps = await lireCorpsJson<UtilisateurConnecteDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'utilisateurId' in corps) {
    return corps
  }

  if (response.ok) {
    throw new ErreurInscriptionApi("L'inscription n'a pas pu être finalisée.")
  }

  throw new ErreurInscriptionApi(
    extraireMessageErreur(
      estCorpsErreurApi(corps) ? corps : null,
      "L'inscription n'a pas pu être finalisée.",
    ),
    extraireErreursParChamp<ChampInscription>(estCorpsErreurApi(corps) ? corps : null),
  )
}

export async function recupererProfilUtilisateur(): Promise<UtilisateurDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/utilisateurs/moi')
  }
  catch {
    throw new ErreurUtilisateursApi("Impossible de charger votre profil.")
  }

  const corps = await lireCorpsJson<UtilisateurDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'utilisateurId' in corps) {
    return corps
  }

  throw new ErreurUtilisateursApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible de charger votre profil."),
    response.status,
  )
}

export async function mettreAJourProfilUtilisateur(
  donnees: ModifierUtilisateurDto,
): Promise<UtilisateurDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/utilisateurs/moi', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurUtilisateursApi("Impossible de mettre à jour le profil.")
  }

  const corps = await lireCorpsJson<UtilisateurDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'utilisateurId' in corps) {
    return corps
  }

  throw new ErreurUtilisateursApi(
    extraireMessageErreur(estCorpsErreurApi(corps) ? corps : null, "Impossible de mettre à jour le profil."),
    response.status,
    extraireErreursParChamp<ChampProfil>(estCorpsErreurApi(corps) ? corps : null),
  )
}

export async function televerserImageProfilUtilisateur(fichier: File): Promise<UtilisateurDto> {
  const donnees = new FormData()
  donnees.append('imageProfil', fichier)

  let response: Response

  try {
    response = await envoyerRequeteApi('/utilisateurs/moi/image', {
      method: 'POST',
      body: donnees,
    })
  }
  catch {
    throw new ErreurUtilisateursApi("Impossible d'enregistrer l'image de profil.")
  }

  const corps = await lireCorpsJson<UtilisateurDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'utilisateurId' in corps) {
    return corps
  }

  throw new ErreurUtilisateursApi(
    extraireMessageErreur(
      estCorpsErreurApi(corps) ? corps : null,
      "Impossible d'enregistrer l'image de profil.",
    ),
    response.status,
    extraireErreursParChamp<ChampImageProfil>(estCorpsErreurApi(corps) ? corps : null),
  )
}

export async function changerMotDePasseUtilisateur(
  donnees: ChangerMotDePasseUtilisateurDto,
): Promise<void> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/utilisateurs/moi/mot-de-passe', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(donnees),
    })
  }
  catch {
    throw new ErreurUtilisateursApi('Impossible de changer le mot de passe.')
  }

  if (response.ok) {
    return
  }

  const corps = await lireCorpsJson<CorpsErreurApi>(response)

  throw new ErreurUtilisateursApi(
    extraireMessageErreur(corps, 'Impossible de changer le mot de passe.'),
    response.status,
    extraireErreursParChamp<ChampMotDePasse>(corps),
  )
}

export async function supprimerCompteUtilisateur(): Promise<void> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/utilisateurs/moi', {
      method: 'DELETE',
    })
  }
  catch {
    throw new ErreurUtilisateursApi('Impossible de supprimer le compte.')
  }

  if (response.ok) {
    return
  }

  const corps = await lireCorpsJson<CorpsErreurApi>(response)

  throw new ErreurUtilisateursApi(
    extraireMessageErreur(corps, 'Impossible de supprimer le compte.'),
    response.status,
  )
}
