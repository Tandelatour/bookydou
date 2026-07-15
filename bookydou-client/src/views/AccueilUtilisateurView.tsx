import { Alert, Button, Loader, Stack, Text } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { UtilisateurDto } from '../dto/utilisateurs/InscriptionUtilisateurDto'
import BannierePagePublique from '../components/public/BannierePagePublique'
import { ErreurConnexionApi, listerUtilisateurs } from '../services/utilisateurs'
import '../styles/page-publique.css'
import '../styles/utilisateurs.css'
import MainView from './MainView'

function AccueilUtilisateurView() {
  const { t } = useTranslation()
  const [utilisateurs, setUtilisateurs] = useState<UtilisateurDto[]>([])
  const [chargement, setChargement] = useState(true)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  const chargerUtilisateurs = useCallback(async () => {
    setChargement(true)
    setMessageErreur(null)

    try {
      const liste = await listerUtilisateurs()
      setUtilisateurs(liste)
    }
    catch (erreur) {
      if (erreur instanceof ErreurConnexionApi) {
        setMessageErreur(erreur.message)
      }
      else {
        setMessageErreur(t('userHome.loadError'))
      }
    }
    finally {
      setChargement(false)
    }
  }, [t])

  useEffect(() => {
    void chargerUtilisateurs()
  }, [chargerUtilisateurs])

  return (
    <MainView
      banniere={<BannierePagePublique sansCadre titre={t('userHome.title')} />}
      tailleContenu="md"
      classeContenu="page-publique-main"
    >
      <section className="liste-utilisateurs-section" aria-labelledby="liste-utilisateurs-titre">
        <h2 id="liste-utilisateurs-titre" className="liste-utilisateurs-titre">
          {t('userHome.listTitle')}
        </h2>

        {chargement ? (
          <div className="liste-utilisateurs-etat" aria-live="polite">
            <Loader color="forest" size="sm" />
            <Text>{t('userHome.loading')}</Text>
          </div>
        ) : null}

        {messageErreur ? (
          <Stack gap="md">
            <Alert
              color="red"
              icon={<CircleAlert size={18} aria-hidden="true" />}
              radius="xl"
              variant="light"
            >
              {messageErreur}
            </Alert>
            <Button variant="default" radius="xl" onClick={() => void chargerUtilisateurs()}>
              {t('userHome.retry')}
            </Button>
          </Stack>
        ) : null}

        {!chargement && !messageErreur ? (
          utilisateurs.length > 0 ? (
            <ul className="liste-utilisateurs" aria-label={t('userHome.listTitle')}>
              {utilisateurs.map((utilisateur) => (
                <li key={utilisateur.utilisateurId} className="liste-utilisateurs-element">
                  {utilisateur.login}
                </li>
              ))}
            </ul>
          ) : (
            <Text className="liste-utilisateurs-vide">{t('userHome.empty')}</Text>
          )
        ) : null}
      </section>
    </MainView>
  )
}

export default AccueilUtilisateurView
