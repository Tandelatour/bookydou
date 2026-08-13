import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import RouteProtegee from '../components/public/RouteProtegee'
import AProposView from '../views/AProposView'
import AccueilView from '../views/AccueilView'
import AccueilUtilisateurView from '../views/AccueilUtilisateurView'
import AjouterLivreView from '../views/AjouterLivreView'
import ConnexionView from '../views/ConnexionView'
import ConfidentialiteView from '../views/ConfidentialiteView'
import CookiesView from '../views/CookiesView'
import DetailCollectionView from '../views/DetailCollectionView'
import DetailLivreView from '../views/DetailLivreView'
import ErreurRouteView from '../views/ErreurRouteView'
import EditerLivreView from '../views/EditerLivreView'
import FormulaireCollectionView from '../views/FormulaireCollectionView'
import HistoireBookydouView from '../views/HistoireBookydouView'
import InscriptionView from '../views/InscriptionView'
import MentionsLegalesView from '../views/MentionsLegalesView'
import MesCollectionsView from '../views/MesCollectionsView'
import PlanDuSiteView from '../views/PlanDuSiteView'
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
    path: '/histoire-bookydou',
    element: <HistoireBookydouView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/a-propos',
    element: <AProposView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/plan-du-site',
    element: <PlanDuSiteView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/mentions-legales',
    element: <MentionsLegalesView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/confidentialite',
    element: <ConfidentialiteView />,
    errorElement: elementErreurRoute,
  },
  {
    path: '/cookies',
    element: <CookiesView />,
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
