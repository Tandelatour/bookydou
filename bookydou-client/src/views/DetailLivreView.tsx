import { Alert, Button, Group, Loader, Paper, Stack, Text } from '@mantine/core'
import { CircleAlert, Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import CouvertureLivre from '../components/livres/CouvertureLivre'
import BannierePagePublique from '../components/public/BannierePagePublique'
import type { LivreDto } from '../dto/livres/LivreDto'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import { ErreurLivresApi, recupererLivre } from '../services/livres'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function DetailLivreView() {
  const { t } = useTranslation()
  const { livreId } = useParams()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [searchParams] = useSearchParams()
  const collectionId = searchParams.get('collectionId')
  const [livre, setLivre] = useState<LivreDto | null>(null)
  const [chargement, setChargement] = useState(true)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  useEffect(() => {
    async function chargerLivre() {
      setChargement(true)
      setMessageErreur(null)

      try {
        setLivre(await recupererLivre(Number(livreId)))
      }
      catch (erreur) {
        if (erreur instanceof ErreurLivresApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        setMessageErreur(
          erreur instanceof ErreurLivresApi
            ? erreur.message
            : t('bookDetail.loadError'),
        )
      }
      finally {
        setChargement(false)
      }
    }

    void chargerLivre()
  }, [actualiserUtilisateurConnecte, livreId, t])

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          surTitre={t('bookDetail.eyebrow')}
          titre={livre?.titre ?? t('bookDetail.titleFallback')}
          description={livre?.auteurTexte ?? ''}
        />
      }
      tailleContenu="lg"
      classeContenu="page-publique-main"
    >
      <Stack className="espace-utilisateur-shell" gap="lg">
        {chargement ? (
          <div className="liste-utilisateurs-etat">
            <Loader color="forest" size="sm" />
            <Text>{t('bookDetail.loading')}</Text>
          </div>
        ) : null}

        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        {livre ? (
          <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
            <Group className="espace-utilisateur-livre-apercu" wrap="nowrap">
              <CouvertureLivre imageUrl={livre.imageUrl} titre={livre.titre} />
              <Stack gap="md" className="espace-utilisateur-livre-apercu-corps">
                <Group>
                  <Button component={Link} to={`/livres/${livre.livreId}/modifier`} radius="xl" variant="light" color="forest" leftSection={<Pencil size={18} aria-hidden="true" />}>
                    {t('bookDetail.edit')}
                  </Button>
                  {collectionId ? (
                    <Button component={Link} to={`/collections/${collectionId}`} radius="xl" variant="subtle" color="forest">
                      {t('bookDetail.backToCollection')}
                    </Button>
                  ) : (
                    <Button component={Link} to="/collections/gestion" radius="xl" variant="subtle" color="forest">
                      {t('bookDetail.backToCollections')}
                    </Button>
                  )}
                </Group>
                <Text className="espace-utilisateur-meta">{livre.isbn}</Text>
                <Text className="espace-utilisateur-texte">{livre.description || t('bookDetail.noDescription')}</Text>
                <Text className="espace-utilisateur-texte">
                  {t('bookDetail.publisher')}: {livre.editeur || t('bookDetail.notProvided')}
                </Text>
                <Text className="espace-utilisateur-texte">
                  {t('bookDetail.edition')}: {livre.editionNom || t('bookDetail.notProvided')}
                </Text>
                <Text className="espace-utilisateur-texte">
                  {t('bookDetail.tome')}: {livre.tome || t('bookDetail.notProvided')}
                </Text>
                <Text className="espace-utilisateur-texte">
                  {t('bookDetail.datePublication')}: {livre.datePublication || t('bookDetail.notProvided')}
                </Text>
                <Text className="espace-utilisateur-texte">
                  {t('bookDetail.note')}: {livre.note ?? t('bookDetail.notProvided')}
                </Text>
              </Stack>
            </Group>
          </Paper>
        ) : null}
      </Stack>
    </MainView>
  )
}

export default DetailLivreView
