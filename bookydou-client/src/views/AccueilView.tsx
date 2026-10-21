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
  const referenceSectionFonctionnalites = useRef<HTMLElement | null>(null)
  const imageLivres = useVisibiliteProche<HTMLDivElement>()
  const sectionFonctionnalites = useVisibiliteProche<HTMLElement>('0px 0px -8% 0px')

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
          <BanniereAccueil onVoirFonctionnalites={faireDefilerVersFonctionnalites} />
          <div className="installation-pwa-mobile">
            <InstallationPwa />
          </div>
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
        ref={(element) => {
          referenceSectionFonctionnalites.current = element
          sectionFonctionnalites.referenceElement.current = element
        }}
        className={`features-section${sectionFonctionnalites.estVisible ? ' features-section-visible' : ''}`}
        id="fonctionnalites"
      >
        <div className="features-grille">
          <div
            className={`accueil-image-illustrative animation-revelation animation-revelation-image${sectionFonctionnalites.estVisible ? ' accueil-image-illustrative-rayons' : ''}`}
            aria-hidden="true"
          />

          <Stack gap="lg" className="features-contenu animation-revelation animation-revelation-contenu">
            <div className="animation-revelation animation-revelation-titre">
              <Title order={2} className="section-title">
                {t('features.sectionTitle')}
              </Title>
              <Text className="section-meta">{t('features.sectionDescription')}</Text>
            </div>

            <SimpleGrid cols={{ base: 1, md: 3 }} spacing="md">
              {definitionsFonctionnalitesAccueil.map((fonctionnalite, indexFonctionnalite) => (
                <CarteFonctionnalite
                  key={fonctionnalite.cle}
                  description={t(`features.items.${fonctionnalite.cle}.description`)}
                  icone={fonctionnalite.icone}
                  ordreAnimation={indexFonctionnalite + 1}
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
