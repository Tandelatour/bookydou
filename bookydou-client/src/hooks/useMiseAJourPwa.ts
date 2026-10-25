import { useSyncExternalStore } from 'react'
import { abonnerMiseAJourPwa, obtenirMiseAJourDisponible } from '../services/pwa/miseAJourPwa'

export function useMiseAJourPwaDisponible(): boolean {
  return useSyncExternalStore(abonnerMiseAJourPwa, obtenirMiseAJourDisponible, () => false)
}
