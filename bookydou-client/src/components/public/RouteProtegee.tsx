import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useUtilisateurConnecte } from '../../services/sessionUtilisateur'

type RouteProtegeeProps = {
  children: ReactNode
}

function RouteProtegee({ children }: RouteProtegeeProps) {
  const utilisateurConnecte = useUtilisateurConnecte()

  if (!utilisateurConnecte) {
    return <Navigate to="/connexion" replace />
  }

  return children
}

export default RouteProtegee
