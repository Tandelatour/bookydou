import { Alert, Button, Group, Modal, Select, Stack, TextInput } from '@mantine/core'
import { CircleAlert, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CollectionDto, CreerCollectionDto } from '../../dto/collections/CollectionDto'
import {
  ErreurCollectionsApi,
  creerCollection,
  listerCollections,
  obtenirCollectionsEnCache,
} from '../../services/collections'

type SelecteurCollectionAjoutLivreProps = {
  collectionIdInitiale: number | null
  onCollectionIdChange: (collectionId: number | null) => void
}

function SelecteurCollectionAjoutLivre({
  collectionIdInitiale,
  onCollectionIdChange,
}: SelecteurCollectionAjoutLivreProps) {
  const { t } = useTranslation()
  const [collectionsInitiales] = useState(obtenirCollectionsEnCache)
  const [collections, setCollections] = useState<CollectionDto[]>(collectionsInitiales ?? [])
  const [estEnChargement, setEstEnChargement] = useState(!collectionsInitiales)
  const [modalOuverte, setModalOuverte] = useState(false)
  const [estEnCreation, setEstEnCreation] = useState(false)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [valeursNouvelleCollection, setValeursNouvelleCollection] = useState<CreerCollectionDto>({
    nom: '',
    description: '',
  })

  const collectionIdCouranteRef = useRef(collectionIdInitiale)
  collectionIdCouranteRef.current = collectionIdInitiale

  // Les collections sont chargées une seule fois : changer de collection ne relance pas le chargement.
  useEffect(() => {
    async function chargerCollections() {
      // Une liste déjà affichée reste utilisable pendant sa mise à jour.
      if (!obtenirCollectionsEnCache()) setEstEnChargement(true)

      try {
        const collectionsChargees = await listerCollections()
        setCollections(collectionsChargees)

        const collectionIdCourante = collectionIdCouranteRef.current
        const collectionCouranteValide = collectionIdCourante !== null
          && collectionsChargees.some((collection) => collection.collectionId === collectionIdCourante)

        if (!collectionCouranteValide) {
          onCollectionIdChange(
            collectionsChargees.find((collection) => collection.estParDefaut)?.collectionId
              ?? collectionsChargees[0]?.collectionId
              ?? null,
          )
        }
      }
      catch (erreur) {
        setMessageErreur(
          erreur instanceof ErreurCollectionsApi
            ? erreur.message
            : t('books.collectionLoadError'),
        )
      }
      finally {
        setEstEnChargement(false)
      }
    }

    void chargerCollections()
  }, [onCollectionIdChange, t])

  async function creerNouvelleCollection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEstEnCreation(true)
    setMessageErreur(null)

    try {
      const collection = await creerCollection({
        nom: valeursNouvelleCollection.nom.trim(),
        description: valeursNouvelleCollection.description.trim(),
      })

      setCollections((collectionsActuelles) => [...collectionsActuelles, collection])
      onCollectionIdChange(collection.collectionId)
      setValeursNouvelleCollection({ nom: '', description: '' })
      setModalOuverte(false)
    }
    catch (erreur) {
      setMessageErreur(
        erreur instanceof ErreurCollectionsApi
          ? erreur.message
          : t('books.collectionCreateError'),
      )
    }
    finally {
      setEstEnCreation(false)
    }
  }

  return (
    <Stack gap="xs" className="ajout-livre-collection">
      <Group align="end" gap="sm" wrap="nowrap">
        <Select
          label={t('books.collectionLabel')}
          placeholder={t('books.collectionPlaceholder')}
          data={collections.map((collection) => ({
            value: String(collection.collectionId),
            label: collection.estParDefaut
              ? `${collection.nom} (${t('books.collectionDefault')})`
              : collection.nom,
          }))}
          value={collectionIdInitiale?.toString() ?? null}
          onChange={(valeur) => onCollectionIdChange(valeur ? Number(valeur) : null)}
          disabled={estEnChargement}
          searchable
          allowDeselect={false}
          className="ajout-livre-collection-selecteur"
        />
        <Button
          type="button"
          variant="light"
          color="forest"
          radius="xl"
          leftSection={<Plus size={16} aria-hidden="true" />}
          onClick={() => {
            setMessageErreur(null)
            setModalOuverte(true)
          }}
        >
          {t('books.collectionCreateAction')}
        </Button>
      </Group>

      {messageErreur ? (
        <Alert color="red" icon={<CircleAlert size={17} aria-hidden="true" />} radius="lg" variant="light">
          {messageErreur}
        </Alert>
      ) : null}

      <Modal
        opened={modalOuverte}
        onClose={() => setModalOuverte(false)}
        title={t('books.collectionCreateTitle')}
        centered
        radius="xl"
      >
        <form onSubmit={(event) => void creerNouvelleCollection(event)}>
          <Stack gap="md">
            <TextInput
              label={t('collectionForm.fields.nom')}
              placeholder={t('collectionForm.fields.nom')}
              value={valeursNouvelleCollection.nom}
              onChange={(event) => setValeursNouvelleCollection((valeurs) => ({
                ...valeurs,
                nom: event.currentTarget.value,
              }))}
              required
              autoFocus
            />
            <TextInput
              label={t('collectionForm.fields.description')}
              placeholder={t('collectionForm.fields.description')}
              value={valeursNouvelleCollection.description}
              onChange={(event) => setValeursNouvelleCollection((valeurs) => ({
                ...valeurs,
                description: event.currentTarget.value,
              }))}
            />
            <Group justify="flex-end">
              <Button type="button" variant="subtle" color="gray" onClick={() => setModalOuverte(false)}>
                {t('books.collectionCancel')}
              </Button>
              <Button type="submit" color="forest" radius="xl" loading={estEnCreation}>
                {t('books.collectionCreateConfirm')}
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  )
}

export default SelecteurCollectionAjoutLivre
