import type { UtilisateurSuggestionDto } from '../dto/utilisateurs/UtilisateurSuggestionDto'
import type {
  ModifierUtilisateurDto,
  UtilisateurDto,
} from '../dto/utilisateurs/ProfilUtilisateurDto'
import {
  estCorpsErreurApi,
  envoyerRequeteApi,
  extraireMessageErreurApi,
  lireCorpsJson,
  type CorpsErreurApi,
} from './api'
import { supprimerIdentifiantConnexion } from './authentification'

type ChampProfil = keyof ModifierUtilisateurDto
type ChampImageProfil = 'imageProfil'
type ErreursParChamp<T extends string> = Partial<Record<T, string>>

export class ErreurUtilisateursApi extends Error {
  readonly codeStatut: number | null
  readonly erreursParChamp: ErreursParChamp<ChampProfil | ChampImageProfil>

  constructor(
    message: string,
    codeStatut: number | null = null,
    erreursParChamp: ErreursParChamp<ChampProfil | ChampImageProfil> = {},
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
    extraireMessageErreurApi(
      Array.isArray(corps) ? null : corps,
      'Impossible de rechercher les utilisateurs.',
    ),
    response.status,
  )
}

function mapperNomChampApi(
  nomChamp: string,
): ChampProfil | ChampImageProfil | null {
  switch (nomChamp.toLowerCase()) {
    case 'email':
      return 'email'
    case 'login':
      return 'login'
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
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de charger votre profil."),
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
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de mettre à jour le profil."),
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
    extraireMessageErreurApi(
      estCorpsErreurApi(corps) ? corps : null,
      "Impossible d'enregistrer l'image de profil.",
    ),
    response.status,
    extraireErreursParChamp<ChampImageProfil>(estCorpsErreurApi(corps) ? corps : null),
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
    await supprimerIdentifiantConnexion()
    return
  }

  const corps = await lireCorpsJson<CorpsErreurApi>(response)

  throw new ErreurUtilisateursApi(
    extraireMessageErreurApi(corps, 'Impossible de supprimer le compte.'),
    response.status,
  )
}
