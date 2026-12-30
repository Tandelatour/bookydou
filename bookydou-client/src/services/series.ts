import type { SagasCollectionDto } from '../dto/collections/SagasCollectionDto'
import type { RechercheSeriesDto, ResultatRechercheSeriesDto } from '../dto/livres/SerieLivresDto'
import { envoyerRequeteApiAvecCorps } from './api'

export async function rechercherSeries(donnees: RechercheSeriesDto): Promise<ResultatRechercheSeriesDto> {
  const { response, corps } = await envoyerRequeteApiAvecCorps<ResultatRechercheSeriesDto>('/series/recherche', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(donnees),
  })

  if (!response.ok || !corps) {
    throw new Error('Recherche de séries impossible.')
  }

  return corps
}

// Simple aide à la frappe : en cas de problème, aucune proposition n'est affichée.
export async function proposerSeries(terme: string): Promise<string[]> {
  try {
    const { response, corps } = await envoyerRequeteApiAvecCorps<string[]>(`/series/propositions?terme=${encodeURIComponent(terme)}`)
    return response.ok && Array.isArray(corps) ? corps : []
  }
  catch {
    return []
  }
}

export async function listerSagasCollection(collectionId: number): Promise<SagasCollectionDto> {
  const { response, corps } = await envoyerRequeteApiAvecCorps<SagasCollectionDto>(`/collections/${collectionId}/sagas`)

  if (!response.ok || !corps) {
    throw new Error('Affichage des sagas impossible.')
  }

  return corps
}
