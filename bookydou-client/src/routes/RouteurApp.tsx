import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import RouteProtegee from '../components/public/RouteProtegee'
import AccueilView from '../views/AccueilView'
import AccueilUtilisateurView from '../views/AccueilUtilisateurView'
import ConnexionView from '../views/ConnexionView'
import InscriptionView from '../views/InscriptionView'

const routeur = createBrowserRouter([
  {
    path: '/',
    element: <AccueilView />,
  },
  {
    path: '/connexion',
    element: <ConnexionView />,
  },
  {
    path: '/inscription',
    element: <InscriptionView />,
  },
  {
    path: '/accueil-utilisateur',
    element: (
      <RouteProtegee>
        <AccueilUtilisateurView />
      </RouteProtegee>
    ),
  },
])

function RouteurApp() {
  return <RouterProvider router={routeur} />
}

export default RouteurApp
