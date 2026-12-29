import { envoyerRequeteApi } from './api'

const cheminImageProtegee = /\/api(\/(?:livres|utilisateurs)\/\d+\/image)(\?v=\d+)?$/

// Une image envoyée par un utilisateur est servie par l'API, qui exige une connexion. Seul le chemin est
// repris : la requête part toujours vers l'API Bookydou, jamais vers le domaine écrit dans l'adresse.
export function extraireCheminImageProtegee(imageUrl: string | null | undefined): string | null {
  const correspondance = imageUrl?.trim().match(cheminImageProtegee)
  return correspondance ? `${correspondance[1]}${correspondance[2] ?? ''}` : null
}

export async function chargerImageProtegee(chemin: string, signal: AbortSignal): Promise<Blob> {
  const response = await envoyerRequeteApi(chemin, { headers: { Accept: 'image/*' }, signal })

  if (!response.ok) {
    throw new Error(`Image indisponible (${response.status}).`)
  }

  return response.blob()
}
