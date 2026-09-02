import { BookOpen, Library, Plus, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { useSessionUtilisateur, useUtilisateurConnecte } from '../../hooks/useSessionUtilisateur'

type ElementNavigation = {
  chemin: string
  libelle: string
  ariaLabel: string
  icone: typeof Library
  central?: boolean
}

function NavigationMobile() {
  const { t } = useTranslation()
  const location = useLocation()
  const utilisateurConnecte = useUtilisateurConnecte()
  const { sessionChargee } = useSessionUtilisateur()

  if (!sessionChargee || !utilisateurConnecte) return null

  const elements: ElementNavigation[] = [
    { chemin: '/accueil-utilisateur', libelle: t('header.mobileLibrary'), ariaLabel: t('header.mobileLibraryAriaLabel'), icone: Library },
    { chemin: '/collections/gestion', libelle: t('header.collections'), ariaLabel: t('header.mobileCollectionsAriaLabel'), icone: BookOpen },
    { chemin: '/livres/ajout', libelle: t('header.addBook'), ariaLabel: t('header.addBook'), icone: Plus, central: true },
    { chemin: '/profil', libelle: t('header.profile'), ariaLabel: t('header.profile'), icone: UserRound },
  ]

  const estActif = (chemin: string) => chemin === '/accueil-utilisateur'
    ? location.pathname.startsWith('/collections/')
    : location.pathname === chemin || location.pathname.startsWith(`${chemin}/`)

  return (
    <nav className="navigation-mobile" aria-label={t('header.mobileNavigationAriaLabel')}>
      <div className="navigation-mobile-contenu">
        {elements.map(({ chemin, libelle, ariaLabel, icone: Icone, central }) => {
          const actif = estActif(chemin)
          return (
            <Link
              key={chemin}
              to={chemin}
              className={`navigation-mobile-lien${central ? ' navigation-mobile-lien-central' : ''}${actif ? ' navigation-mobile-lien-actif' : ''}`}
              aria-label={ariaLabel}
              aria-current={actif ? 'page' : undefined}
            >
              <span className="navigation-mobile-icone" aria-hidden="true"><Icone size={central ? 25 : 21} strokeWidth={central ? 2.2 : 2} /></span>
              <span className="navigation-mobile-libelle">{libelle}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

export default NavigationMobile
