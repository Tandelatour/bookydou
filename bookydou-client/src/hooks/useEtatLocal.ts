import { useState } from 'react'

/** Conserve un état d'écran entre deux ouvertures de la page. */
export function useEtatLocal<T>(cle: string, valeurInitiale: T) {
  const [valeur, setValeur] = useState<T>(() => {
    const valeurStockee = window.localStorage.getItem(cle)

    if (!valeurStockee) {
      return valeurInitiale
    }

    try {
      return JSON.parse(valeurStockee) as T
    }
    catch {
      return valeurInitiale
    }
  })

  function definirValeur(prochaineValeur: T) {
    setValeur(prochaineValeur)
    window.localStorage.setItem(cle, JSON.stringify(prochaineValeur))
  }

  return [valeur, definirValeur] as const
}
