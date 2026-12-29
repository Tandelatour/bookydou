import { BookOpen, Library, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { obtenirCollectionsEnCache } from '../../services/collections'
import { useSessionUtilisateur, useUtilisateurConnecte } from '../../hooks/useSessionUtilisateur'

type ElementNavigation = {
  chemin: string
  destination?: string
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

  // Pendant une saisie, la place revient au bouton d'enregistrement.
  const estFormulaire = /\/modifier$|^\/collections\/nouvelle$/.test(location.pathname)

  if (!sessionChargee || !utilisateurConnecte || estFormulaire) return null

  const elements: ElementNavigation[] = [
    { chemin: '/accueil-utilisateur', libelle: t('header.mobileLibrary'), ariaLabel: t('header.mobileLibraryAriaLabel'), icone: Library },
    { chemin: '/livres/ajout', destination: construireLienAjout(location.pathname), libelle: t('header.addBook'), ariaLabel: t('header.addBook'), icone: Plus, central: true },
    { chemin: '/collections/gestion', libelle: t('header.collections'), ariaLabel: t('header.mobileCollectionsAriaLabel'), icone: BookOpen },
  ]

  const estBibliothequeOuverte = location.pathname === '/accueil-utilisateur'
    || (/^\/collections\/\d+$/.test(location.pathname))
  const estActif = (chemin: string) => {
    if (chemin === '/accueil-utilisateur') {
      return estBibliothequeOuverte
    }

    return location.pathname === chemin
  }

  return (
    <nav className="navigation-mobile" aria-label={t('header.mobileNavigationAriaLabel')}>
      <div className="navigation-mobile-contenu">
        {elements.map(({ chemin, destination, libelle, ariaLabel, icone: Icone, central }) => {
          const actif = estActif(chemin)
          return (
            <Link
              key={chemin}
              to={destination ?? chemin}
              className={`navigation-mobile-lien${central ? ' navigation-mobile-lien-central' : ''}${actif ? ' navigation-mobile-lien-actif' : ''}`}
              aria-label={ariaLabel}
              aria-current={actif ? 'page' : undefined}
              onClick={(evenement) => {
                if (actif) {
                  evenement.preventDefault()
                }
              }}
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

// Depuis une collection ouverte, le livre est ajouté à cette collection et non à celle par défaut.
function construireLienAjout(cheminActuel: string): string {
  const collectionId = Number(/^\/collections\/(\d+)$/.exec(cheminActuel)?.[1])
  const collection = obtenirCollectionsEnCache()?.find((element) => element.collectionId === collectionId)
  return collection && collection.role !== 'Lecture' ? `/livres/ajout?collectionId=${collectionId}` : '/livres/ajout'
}

export default NavigationMobile
