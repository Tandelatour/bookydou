import type { SuggestionLivreDto } from './LivreDto'

export type TomeSerieDto = {
  numero: number
  titre: string | null
  livreIdDansCollection: number | null
  livre: SuggestionLivreDto
}

export type SerieLivresDto = {
  nom: string
  tomes: TomeSerieDto[]
}

export type RechercheSeriesDto = {
  terme: string
  collectionId: number | null
}

export type ResultatRechercheSeriesDto = {
  termeCorrige: string | null
  estPartiel: boolean
  series: SerieLivresDto[]
}
