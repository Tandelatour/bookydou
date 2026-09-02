import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSessionUtilisateur } from '../../hooks/useSessionUtilisateur'
import EcranChargement from './EcranChargement'

type RouteProtegeeProps = {
  children: ReactNode
}

function RouteProtegee({ children }: RouteProtegeeProps) {
  const { sessionChargee, utilisateurConnecte } = useSessionUtilisateur()

  if (!sessionChargee) {
    return <EcranChargement />
  }

  if (!utilisateurConnecte) {
    return <Navigate to="/connexion" replace />
  }

  return children
}

export default RouteProtegee
