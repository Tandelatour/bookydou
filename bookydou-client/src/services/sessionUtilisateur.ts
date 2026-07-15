import { useEffect, useState } from 'react'
import type { UtilisateurConnecteDto } from '../dto/utilisateurs/ConnexionUtilisateurDto'

const CLE_STOCKAGE_UTILISATEUR = 'bookydou-utilisateur-connecte'
const NOM_EVENEMENT_UTILISATEUR = 'bookydou-utilisateur-connecte-change'

function lireUtilisateurConnecteDepuisStockage(): UtilisateurConnecteDto | null {
  if (typeof window === 'undefined') {
    return null
  }

  const valeurStockee = window.localStorage.getItem(CLE_STOCKAGE_UTILISATEUR)

  if (!valeurStockee) {
    return null
  }

  try {
    return JSON.parse(valeurStockee) as UtilisateurConnecteDto
  }
  catch {
    window.localStorage.removeItem(CLE_STOCKAGE_UTILISATEUR)
    return null
  }
}

function notifierChangementUtilisateur() {
  window.dispatchEvent(new Event(NOM_EVENEMENT_UTILISATEUR))
}

export function enregistrerUtilisateurConnecte(utilisateur: UtilisateurConnecteDto) {
  window.localStorage.setItem(CLE_STOCKAGE_UTILISATEUR, JSON.stringify(utilisateur))
  notifierChangementUtilisateur()
}

export function supprimerUtilisateurConnecte() {
  window.localStorage.removeItem(CLE_STOCKAGE_UTILISATEUR)
  notifierChangementUtilisateur()
}

export function obtenirUtilisateurConnecte() {
  return lireUtilisateurConnecteDepuisStockage()
}

export function useUtilisateurConnecte() {
  const [utilisateurConnecte, setUtilisateurConnecte] = useState<UtilisateurConnecteDto | null>(
    () => lireUtilisateurConnecteDepuisStockage(),
  )

  useEffect(() => {
    const synchroniserUtilisateur = () => {
      setUtilisateurConnecte(lireUtilisateurConnecteDepuisStockage())
    }

    window.addEventListener('storage', synchroniserUtilisateur)
    window.addEventListener(NOM_EVENEMENT_UTILISATEUR, synchroniserUtilisateur)

    return () => {
      window.removeEventListener('storage', synchroniserUtilisateur)
      window.removeEventListener(NOM_EVENEMENT_UTILISATEUR, synchroniserUtilisateur)
    }
  }, [])

  return utilisateurConnecte
}
