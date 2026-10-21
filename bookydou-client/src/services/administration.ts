import type { TableauDeBordAdministrationDto } from '../dto/administration/TableauDeBordAdministrationDto'
import { envoyerRequeteApi, estCorpsErreurApi, extraireMessageErreurApi, lireCorpsJson, type CorpsErreurApi } from './api'

export class ErreurAdministrationApi extends Error {
  readonly codeStatut: number | null

  constructor(message: string, codeStatut: number | null = null) {
    super(message)
    this.name = 'ErreurAdministrationApi'
    this.codeStatut = codeStatut
  }
}

export async function recupererTableauDeBordAdministration(): Promise<TableauDeBordAdministrationDto> {
  let response: Response

  try {
    response = await envoyerRequeteApi('/administration/tableau-de-bord')
  }
  catch {
    throw new ErreurAdministrationApi("Impossible de charger l'administration.")
  }

  const corps = await lireCorpsJson<TableauDeBordAdministrationDto | CorpsErreurApi>(response)

  if (response.ok && corps && 'nombreUtilisateurs' in corps) {
    return corps
  }

  throw new ErreurAdministrationApi(
    extraireMessageErreurApi(estCorpsErreurApi(corps) ? corps : null, "Impossible de charger l'administration."),
    response.status,
  )
}
