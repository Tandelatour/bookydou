import { useEffect, useRef } from 'react'
import { Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import NavigationMobile from './NavigationMobile'
import { useFinEcranDemarrage } from '../../hooks/useFinEcranDemarrage'

export type ContexteTransitionVueMobile = {
  classeTransitionVue: string
  cleVue: string
}

function TransitionVuesMobile() {
  const location = useLocation()
  useFinEcranDemarrage()
  const dernierIndexHistorique = useRef<number | null>(null)
  const dernierePositionNavigation = useRef<number | null>(null)
  const indexHistorique = lireIndexHistorique()
  const positionNavigation = lirePositionNavigation(location.pathname)
  const estVuePrivee = estCheminPrive(location.pathname)
  const peutAnimer = estVuePrivee && (
    dernierePositionNavigation.current !== null
    || dernierIndexHistorique.current !== null
  )
  const direction = determinerDirection(
    positionNavigation,
    dernierePositionNavigation.current,
    indexHistorique,
    dernierIndexHistorique.current,
  )

  useEffect(() => {
    if (indexHistorique !== null) {
      dernierIndexHistorique.current = indexHistorique
    }
    dernierePositionNavigation.current = positionNavigation
  }, [indexHistorique, location.key, positionNavigation])

  const classeTransition = peutAnimer
    ? `transition-vue-mobile transition-vue-mobile-${direction}`
    : 'transition-vue-mobile'

  return (
    <>
      <Outlet context={{ classeTransitionVue: classeTransition, cleVue: location.key } satisfies ContexteTransitionVueMobile} />
      <NavigationMobile />
      {/* Une collection se rouvre là où on l'avait laissée ; les autres vues s'ouvrent en haut. */}
      <ScrollRestoration getKey={(vue) => /^\/collections\/\d+$/.test(vue.pathname) ? vue.pathname : vue.key} />
    </>
  )
}

function lireIndexHistorique(): number | null {
  const index = window.history.state?.idx
  return typeof index === 'number' ? index : null
}

function estCheminPrive(chemin: string) {
  return chemin === '/accueil-utilisateur'
    || chemin.startsWith('/profil')
    || chemin.startsWith('/collections')
    || chemin.startsWith('/livres')
}

function lirePositionNavigation(chemin: string): number | null {
  if (chemin === '/accueil-utilisateur' || (chemin.startsWith('/collections/') && !chemin.startsWith('/collections/gestion') && !chemin.startsWith('/collections/nouvelle') && !chemin.endsWith('/modifier'))) {
    return 0
  }

  if (chemin.startsWith('/livres')) {
    return 1
  }

  if (chemin === '/collections/gestion' || chemin === '/collections/nouvelle' || chemin.endsWith('/modifier')) {
    return 2
  }

  return null
}

function determinerDirection(
  positionActuelle: number | null,
  positionPrecedente: number | null,
  indexActuel: number | null,
  indexPrecedent: number | null,
) {
  if (positionActuelle !== null && positionPrecedente !== null && positionActuelle !== positionPrecedente) {
    return positionActuelle > positionPrecedente ? 'avant' : 'arriere'
  }

  return indexActuel !== null && indexPrecedent !== null && indexActuel < indexPrecedent
    ? 'arriere'
    : 'avant'
}

export default TransitionVuesMobile
