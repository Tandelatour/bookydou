import { Alert, Button, FileInput, Loader, NumberInput, Paper, Stack, Text, TextInput, Textarea, Title } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router-dom'
import BannierePagePublique from '../components/public/BannierePagePublique'
import type { ModifierLivreDto } from '../dto/livres/LivreDto'
import { useSessionUtilisateur } from '../hooks/useSessionUtilisateur'
import { ErreurLivresApi, modifierLivre, recupererLivre, televerserImageCouverture } from '../services/livres'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

const valeursInitiales: ModifierLivreDto = {
  titre: '',
  auteurTexte: '',
  description: '',
  editeur: '',
  editionNom: '',
  tome: '',
  imageUrl: '',
  datePublication: '',
  note: null,
}

function EditerLivreView() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { livreId } = useParams()
  const { actualiserUtilisateurConnecte } = useSessionUtilisateur()
  const [valeurs, setValeurs] = useState<ModifierLivreDto>(valeursInitiales)
  const [chargement, setChargement] = useState(true)
  const [estEnCoursSoumission, setEstEnCoursSoumission] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [imageCouverture, setImageCouverture] = useState<File | null>(null)

  useEffect(() => {
    async function chargerLivre() {
      setChargement(true)
      setMessageErreur(null)

      try {
        const livre = await recupererLivre(Number(livreId))
        setValeurs({
          titre: livre.titre,
          auteurTexte: livre.auteurTexte,
          description: livre.description ?? '',
          editeur: livre.editeur ?? '',
          editionNom: livre.editionNom ?? '',
          tome: livre.tome ?? '',
          imageUrl: livre.imageUrl ?? '',
          datePublication: livre.datePublication ?? '',
          note: livre.note,
        })
      }
      catch (erreur) {
        if (erreur instanceof ErreurLivresApi && erreur.codeStatut === 401) {
          await actualiserUtilisateurConnecte()
          return
        }

        setMessageErreur(
          erreur instanceof ErreurLivresApi
            ? erreur.message
            : t('bookEdit.loadError'),
        )
      }
      finally {
        setChargement(false)
      }
    }

    void chargerLivre()
  }, [actualiserUtilisateurConnecte, livreId, t])

  async function soumettre(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEstEnCoursSoumission(true)
    setMessageErreur(null)

    try {
      let livre = await modifierLivre(Number(livreId), {
        ...valeurs,
        titre: valeurs.titre.trim(),
        auteurTexte: valeurs.auteurTexte.trim(),
        description: valeurs.description.trim(),
        editeur: valeurs.editeur.trim(),
        editionNom: valeurs.editionNom.trim(),
        tome: valeurs.tome.trim(),
        imageUrl: valeurs.imageUrl.trim(),
        datePublication: valeurs.datePublication.trim(),
      })

      if (imageCouverture) {
        livre = await televerserImageCouverture(livre.livreId, imageCouverture)
      }

      void navigate(`/livres/${livre.livreId}`, { replace: true })
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurLivresApi
          ? erreur.message
          : t('bookEdit.saveError'),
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
          surTitre={t('books.eyebrow')}
          titre={t('bookEdit.title')}
          description={t('bookEdit.description')}
        />
      }
      tailleContenu="lg"
      classeContenu="page-publique-main"
    >
      <Paper className="espace-utilisateur-carte espace-utilisateur-carte-form" radius="xl" p="xl">
        {chargement ? (
          <div className="liste-utilisateurs-etat">
            <Loader color="forest" size="sm" />
            <Text>{t('bookEdit.loading')}</Text>
          </div>
        ) : (
          <form onSubmit={soumettre}>
            <Stack gap="md">
              <Title order={2} className="espace-utilisateur-titre">
                {t('bookEdit.sectionTitle')}
              </Title>
              <TextInput
                label={t('books.fields.titre')}
                value={valeurs.titre}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, titre: valeur }))
                }}
                radius="xl"
                required
              />
              <TextInput
                label={t('books.fields.auteurTexte')}
                value={valeurs.auteurTexte}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, auteurTexte: valeur }))
                }}
                radius="xl"
                required
              />
              <TextInput
                label={t('books.fields.editeur')}
                value={valeurs.editeur}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, editeur: valeur }))
                }}
                radius="xl"
              />
              <TextInput
                label={t('books.fields.editionNom')}
                value={valeurs.editionNom}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, editionNom: valeur }))
                }}
                radius="xl"
              />
              <TextInput
                label={t('books.fields.tome')}
                value={valeurs.tome}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, tome: valeur }))
                }}
                radius="xl"
              />
              <TextInput
                label={t('books.fields.imageUrl')}
                value={valeurs.imageUrl}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, imageUrl: valeur }))
                }}
                radius="xl"
              />
              <FileInput
                label={t('books.fields.imageUpload')}
                placeholder={t('books.fields.imageUploadPlaceholder')}
                accept="image/jpeg,image/png,image/webp"
                clearable
                value={imageCouverture}
                onChange={setImageCouverture}
                radius="xl"
              />
              <TextInput
                label={t('books.fields.datePublication')}
                value={valeurs.datePublication}
                onChange={(event) => {
                  const valeur = event.currentTarget.value
                  setValeurs((precedentes) => ({ ...precedentes, datePublication: valeur }))
                }}
                radius="xl"
              />
              <NumberInput label={t('books.fields.note')} value={valeurs.note ?? undefined} onChange={(value) => { setValeurs((precedentes) => ({ ...precedentes, note: typeof value === 'number' ? value : null })) }} min={0} max={5} radius="xl" />
              <Textarea
                label={t('books.fields.description')}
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
                {t('bookEdit.save')}
              </Button>
            </Stack>
          </form>
        )}
      </Paper>
    </MainView>
  )
}

export default EditerLivreView
