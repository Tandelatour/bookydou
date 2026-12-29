import { lazy, Suspense } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import TransitionVuesMobile from '../components/navigation/TransitionVuesMobile'
import EcranChargement, { DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS } from '../components/public/EcranChargement'
import RouteProtegee from '../components/public/RouteProtegee'
import { chargerDetailCollectionView, chargerProfilView } from '../utils/chargementVues'
import ConnexionView from '../views/ConnexionView'
const AProposView = lazy(() => import('../views/AProposView'))
const AccueilView = lazy(() => import('../views/AccueilView'))
const AccueilUtilisateurView = lazy(() => import('../views/AccueilUtilisateurView'))
const AdministrationView = lazy(() => import('../views/AdministrationView'))
const AjouterLivreView = lazy(() => import('../views/AjouterLivreView'))
const ConfidentialiteView = lazy(() => import('../views/ConfidentialiteView'))
const CookiesView = lazy(() => import('../views/CookiesView'))
const DetailCollectionView = lazy(chargerDetailCollectionView)
const DetailLivreView = lazy(() => import('../views/DetailLivreView'))
const ErreurRouteView = lazy(() => import('../views/ErreurRouteView'))
const EditerLivreView = lazy(() => import('../views/EditerLivreView'))
const FormulaireCollectionView = lazy(() => import('../views/FormulaireCollectionView'))
const HistoireBookydouView = lazy(() => import('../views/HistoireBookydouView'))
const InscriptionView = lazy(() => import('../views/InscriptionView'))
const MentionsLegalesView = lazy(() => import('../views/MentionsLegalesView'))
const MesCollectionsView = lazy(() => import('../views/MesCollectionsView'))
const PlanDuSiteView = lazy(() => import('../views/PlanDuSiteView'))
const ProfilView = lazy(chargerProfilView)
const TicketsView = lazy(() => import('../views/TicketsView'))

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
        path: '/administration',
        element: (
          <RouteProtegee>
            <AdministrationView />
          </RouteProtegee>
        ),
        errorElement: elementErreurRoute,
      },
      {
        path: '/signaler',
        element: (
          <RouteProtegee>
            <TicketsView />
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
  return (
    <Suspense fallback={<EcranChargement delaiMs={DELAI_AFFICHAGE_CHARGEMENT_NON_BLOQUANT_MS} pleinEcran />}>
      <RouterProvider router={routeur} />
    </Suspense>
  )
}

export default RouteurApp
