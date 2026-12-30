import type { TomeSerieDto } from '../livres/SerieLivresDto'

export type LivreSagaDto = {
  livreId: number
  numero: number | null
}

export type SagaCollectionDto = {
  cle: string
  nom: string
  etat: 'AVerifier' | 'Trouvee' | 'Introuvable'
  livres: LivreSagaDto[]
  tomesManquants: TomeSerieDto[]
  numerosSansFiche: number[]
}

export type SagasCollectionDto = {
  sagas: SagaCollectionDto[]
  livresHorsSaga: number[]
}
