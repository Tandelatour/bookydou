import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import RouteProtegee from '../components/public/RouteProtegee'
import AccueilView from '../views/AccueilView'
import AccueilUtilisateurView from '../views/AccueilUtilisateurView'
import AjouterLivreView from '../views/AjouterLivreView'
import ConnexionView from '../views/ConnexionView'
import DetailCollectionView from '../views/DetailCollectionView'
import DetailLivreView from '../views/DetailLivreView'
import ErreurRouteView from '../views/ErreurRouteView'
import EditerLivreView from '../views/EditerLivreView'
import FormulaireCollectionView from '../views/FormulaireCollectionView'
import InscriptionView from '../views/InscriptionView'
import MesCollectionsView from '../views/MesCollectionsView'
import ProfilView from '../views/ProfilView'

const elementErreurRoute = <ErreurRouteView />

const routeur = createBrowserRouter([
  {
    path: '/',
    element: <AccueilView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/connexion',
    element: <ConnexionView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/inscription',
    element: <InscriptionView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/accueil-utilisateur',
    element: (
      <RouteProtegee>
        <AccueilUtilisateurView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/profil',
    element: (
      <RouteProtegee>
        <ProfilView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/mes-collections',
    element: (
      <RouteProtegee>
        <MesCollectionsView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/collections/nouvelle',
    element: (
      <RouteProtegee>
        <FormulaireCollectionView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/collections/:collectionId',
    element: (
      <RouteProtegee>
        <DetailCollectionView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/collections/:collectionId/modifier',
    element: (
      <RouteProtegee>
        <FormulaireCollectionView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/livres/ajout',
    element: (
      <RouteProtegee>
        <AjouterLivreView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/livres/:livreId',
    element: (
      <RouteProtegee>
        <DetailLivreView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '/livres/:livreId/modifier',
    element: (
      <RouteProtegee>
        <EditerLivreView />
      </RouteProtegee>
    ),
    errorElement: elementErreurRoute,
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
    errorElement: elementErreurRoute,
  },
])

function RouteurApp() {
  return <RouterProvider router={routeur} />
}

export default RouteurApp
