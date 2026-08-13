import { Alert, Button, Loader, Paper, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import BannierePagePublique from '../components/public/BannierePagePublique'
import type { CreerCollectionDto } from '../dto/collections/CollectionDto'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import {
  ErreurCollectionsApi,
  creerCollection,
  modifierCollection,
  recupererCollection,
} from '../services/collections'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function FormulaireCollectionView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { collectionId } = useParams()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [valeurs, setValeurs] = useState<CreerCollectionDto>(() => ({
    nom: collectionId ? '' : t('collectionForm.defaultName'),
    description: '',
  }))
  const [chargement, setChargement] = useState(Boolean(collectionId))
  const [estEnCoursSoumission, setEstEnCoursSoumission] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)

  const modeEdition = Boolean(collectionId)

  useEffect(() => {
    if (!collectionId) {
      return
    }

    async function chargerCollection() {
      setChargement(true)
      setMessageErreur(null)

      try {
        const collection = await recupererCollection(Number(collectionId))
        setValeurs({
          nom: collection.nom,
          description: collection.description ?? '',
        })
      }
      catch (erreur) {
        if (erreur instanceof ErreurCollectionsApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        setMessageErreur(
          erreur instanceof ErreurCollectionsApi
            ? erreur.message
            : t('collectionForm.loadError'),
        )
      }
      finally {
        setChargement(false)
      }
    }

    void chargerCollection()
  }, [actualiserUtilisateurConnecte, collectionId, t])

  async function soumettre(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEstEnCoursSoumission(true)
    setMessageErreur(null)

    try {
      const donnees = {
        nom: valeurs.nom.trim(),
        description: valeurs.description.trim(),
      }
      const collection = modeEdition && collectionId
        ? await modifierCollection(Number(collectionId), donnees)
        : await creerCollection(donnees)

      void navigate(`/collections/${collection.collectionId}`, { replace: true })
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('collectionForm.saveError'),
      )
    }
    finally {
      setEstEnCoursSoumission(false)
    }
  }

  return (
    <MainView
      banniere={
        <BannierePagePublique
          sansCadre
          surTitre={t('collections.eyebrow')}
          titre={modeEdition ? t('collectionForm.editTitle') : t('collectionForm.createTitle')}
          description={modeEdition ? t('collectionForm.editDescription') : t('collectionForm.createDescription')}
        />
      }
      tailleContenu="md"
      classeContenu="page-publique-main"
    >
      <Paper className="espace-utilisateur-carte espace-utilisateur-carte-form" radius="xl" p="xl">
        {chargement ? (
          <div className="liste-utilisateurs-etat">
            <Loader color="forest" size="sm" />
            <Text>{t('collectionForm.loading')}</Text>
          </div>
        ) : (
          <form onSubmit={soumettre}>
            <Stack gap="md">
              <Title order={2} className="espace-utilisateur-titre">
                {t('collectionForm.sectionTitle')}
              </Title>
              <TextInput
                label={t('collectionForm.fields.nom')}
                value={valeurs.nom}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, nom: valeur }))
                }}
                radius="xl"
                required
              />
              <Textarea
                label={t('collectionForm.fields.description')}
                value={valeurs.description}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, description: valeur }))
                }}
                minRows={5}
                radius="xl"
              />
              {messageErreur ? (
                <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
                  {messageErreur}
                </Alert>
              ) : null}
              <Button type="submit" radius="xl" color="forest" loading={estEnCoursSoumission}>
                {modeEdition ? t('collectionForm.editAction') : t('collectionForm.createAction')}
              </Button>
            </Stack>
          </form>
        )}
      </Paper>
    </MainView>
  )
}

export default FormulaireCollectionView
