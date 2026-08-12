import { Loader } from '@mantine/core'
import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSessionUtilisateur } from '../../hooks/useSessionUtilisateur'

type RouteProtegeeProps = {
  children: ReactNode
}

function RouteProtegee({ children }: RouteProtegeeProps) {
  const { sessionChargee, utilisateurConnecte } = useSessionUtilisateur()

  if (!sessionChargee) {
    return <Loader color="forest" size="sm" />
  }

  if (!utilisateurConnecte) {
    return <Navigate to="/connexion" replace />
  }

  return children
}

export default RouteProtegee
