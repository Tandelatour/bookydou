import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import TransitionVuesMobile from '../components/navigation/TransitionVuesMobile'
import RouteProtegee from '../components/public/RouteProtegee'
import EcranChargement from '../components/public/EcranChargement'
import AProposView from '../views/AProposView'
import AccueilView from '../views/AccueilView'
import AccueilUtilisateurView from '../views/AccueilUtilisateurView'
const AjouterLivreView = lazy(() => import('../views/AjouterLivreView'))
import ConnexionView from '../views/ConnexionView'
import ConfidentialiteView from '../views/ConfidentialiteView'
import CookiesView from '../views/CookiesView'
const DetailCollectionView = lazy(() => import('../views/DetailCollectionView'))
const DetailLivreView = lazy(() => import('../views/DetailLivreView'))
import ErreurRouteView from '../views/ErreurRouteView'
const EditerLivreView = lazy(() => import('../views/EditerLivreView'))
const FormulaireCollectionView = lazy(() => import('../views/FormulaireCollectionView'))
import HistoireBookydouView from '../views/HistoireBookydouView'
import InscriptionView from '../views/InscriptionView'
import MentionsLegalesView from '../views/MentionsLegalesView'
const MesCollectionsView = lazy(() => import('../views/MesCollectionsView'))
import PlanDuSiteView from '../views/PlanDuSiteView'
const ProfilView = lazy(() => import('../views/ProfilView'))

const elementErreurRoute = <ErreurRouteView />

const routeur = createBrowserRouter([
  {
    element: <TransitionVuesMobile />,
    children: [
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
        path: '/collections/gestion',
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
    ],
  },
])

function RouteurApp() {
  return <Suspense fallback={<EcranChargement />}><RouterProvider router={routeur} /></Suspense>
}

export default RouteurApp
