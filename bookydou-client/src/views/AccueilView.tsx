import { SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import BanniereAccueil from '../components/accueil/BanniereAccueil'
import CarteFonctionnalite from '../components/accueil/CarteFonctionnalite'
import InstallationPwa from '../components/pwa/InstallationPwa'
import { useVisibiliteProche } from '../hooks/useVisibiliteProche'
import { definitionsFonctionnalitesAccueil } from '../modeles/fonctionnalitesAccueil'
import '../styles/accueil.css'
import MainView from './MainView'

function AccueilView() {
  const { t } = useTranslation()
  const referenceSectionFonctionnalites = useRef<HTMLDivElement | null>(null)
  const imageLivres = useVisibiliteProche<HTMLDivElement>()
  const imageRayons = useVisibiliteProche<HTMLDivElement>()

  const faireDefilerVersFonctionnalites = () => {
    referenceSectionFonctionnalites.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  return (
    <MainView
      banniere={(
        <>
          <div className="installation-pwa-mobile">
            <InstallationPwa />
          </div>
          <BanniereAccueil onVoirFonctionnalites={faireDefilerVersFonctionnalites} />
        </>
      )}
      tailleContenu="xl"
      classeContenu="page-content"
      classeShell="accueil-shell"
    >
      <div
        ref={imageLivres.referenceElement}
        className={`accueil-image-large${imageLivres.estVisible ? ' accueil-image-large-livres' : ''}`}
        aria-hidden="true"
      />

      <section
        className="features-section"
        id="fonctionnalites"
        ref={referenceSectionFonctionnalites}
      >
        <div className="features-grille">
          <div
            ref={imageRayons.referenceElement}
            className={`accueil-image-illustrative${imageRayons.estVisible ? ' accueil-image-illustrative-rayons' : ''}`}
            aria-hidden="true"
          />

          <Stack gap="lg" className="features-contenu">
            <div>
              <Title order={2} className="section-title">
                {t('features.sectionTitle')}
              </Title>
              <Text className="section-meta">{t('features.sectionDescription')}</Text>
            </div>

            <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
              {definitionsFonctionnalitesAccueil.map((fonctionnalite) => (
                <CarteFonctionnalite
                  key={fonctionnalite.cle}
                  description={t(`features.items.${fonctionnalite.cle}.description`)}
                  icone={fonctionnalite.icone}
                  titre={t(`features.items.${fonctionnalite.cle}.title`)}
                />
              ))}
            </SimpleGrid>
          </Stack>
        </div>
      </section>
      <div className="installation-pwa-ordinateur">
        <InstallationPwa />
      </div>
    </MainView>
  )
}

export default AccueilView
