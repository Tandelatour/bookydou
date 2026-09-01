import { Button, FileInput, NumberInput, Paper, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'
import type { Dispatch, FormEvent, SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import type { CreerLivreDto } from '../../dto/livres/LivreDto'
import CouvertureLivre from './CouvertureLivre'

type FormulaireSaisieLivreProps = {
  collectionId: string | null
  estEnCoursCreation: boolean
  estPreRempli: boolean
  imageCouverture: File | null
  onImageCouvertureChange: (image: File | null) => void
  onSoumettre: (event: FormEvent<HTMLFormElement>) => Promise<void>
  onValeursChange: Dispatch<SetStateAction<CreerLivreDto>>
  valeurs: CreerLivreDto
}

function FormulaireSaisieLivre({
  collectionId,
  estEnCoursCreation,
  estPreRempli,
  imageCouverture,
  onImageCouvertureChange,
  onSoumettre,
  onValeursChange,
  valeurs,
}: FormulaireSaisieLivreProps) {
  const { t } = useTranslation()
  const descriptionSaisieManuelle = t('books.manualDescription').trim()

  function mettreAJourChampTexte(cle: keyof CreerLivreDto, valeur: string) {
    onValeursChange((precedentes) => ({ ...precedentes, [cle]: valeur }))
  }

  return (
    <form
      onSubmit={(event) => {
        void onSoumettre(event)
      }}
    >
      <Stack gap="md">
        <Title order={2} className="espace-utilisateur-titre">
          {t('books.manualTitle')}
        </Title>
        {descriptionSaisieManuelle ? (
          <Text className="espace-utilisateur-meta">{descriptionSaisieManuelle}</Text>
        ) : null}
        {estPreRempli ? (
          <Text className="ajout-livre-sous-titre">{t('books.manualEditableHint')}</Text>
        ) : null}

        {(valeurs.imageUrl || valeurs.titre || valeurs.auteurTexte) ? (
          <Paper className="espace-utilisateur-carte espace-utilisateur-carte-secondaire" radius="xl" p="lg">
            <Stack gap="md">
              <CouvertureLivre imageUrl={valeurs.imageUrl} titre={valeurs.titre || valeurs.isbn} />
              <Stack gap="xs">
                <Text className="ajout-livre-titre-carte">{valeurs.titre || valeurs.isbn}</Text>
                {valeurs.auteurTexte ? (
                  <Text className="espace-utilisateur-meta">{valeurs.auteurTexte}</Text>
                ) : null}
              </Stack>
            </Stack>
          </Paper>
        ) : null}

        <div className="ajout-livre-formulaire-grille">
          <TextInput
            label={t('books.fields.isbn')}
            value={valeurs.isbn}
            onChange={(event) => {
              mettreAJourChampTexte('isbn', event.currentTarget.value)
            }}
            radius="xl"
            required
          />
          <TextInput
            label={t('books.fields.titre')}
            value={valeurs.titre}
            onChange={(event) => {
              mettreAJourChampTexte('titre', event.currentTarget.value)
            }}
            radius="xl"
            required
          />
          <TextInput
            label={t('books.fields.auteurTexte')}
            value={valeurs.auteurTexte}
            onChange={(event) => {
              mettreAJourChampTexte('auteurTexte', event.currentTarget.value)
            }}
            radius="xl"
            required
          />
          <TextInput
            label={t('books.fields.editeur')}
            value={valeurs.editeur}
            onChange={(event) => {
              mettreAJourChampTexte('editeur', event.currentTarget.value)
            }}
            radius="xl"
          />
          <TextInput
            label={t('books.fields.editionNom')}
            value={valeurs.editionNom}
            onChange={(event) => {
              mettreAJourChampTexte('editionNom', event.currentTarget.value)
            }}
            radius="xl"
          />
          <TextInput
            label={t('books.fields.tome')}
            value={valeurs.tome}
            onChange={(event) => {
              mettreAJourChampTexte('tome', event.currentTarget.value)
            }}
            radius="xl"
          />
          <TextInput
            label={t('books.fields.imageUrl')}
            value={valeurs.imageUrl}
            onChange={(event) => {
              mettreAJourChampTexte('imageUrl', event.currentTarget.value)
            }}
            radius="xl"
          />
          <TextInput
            label={t('books.fields.datePublication')}
            value={valeurs.datePublication}
            onChange={(event) => {
              mettreAJourChampTexte('datePublication', event.currentTarget.value)
            }}
            radius="xl"
          />
          <NumberInput
            label={t('books.fields.note')}
            value={valeurs.note ?? undefined}
            onChange={(value) => {
              onValeursChange((precedentes) => ({
                ...precedentes,
                note: typeof value === 'number' ? value : null,
              }))
            }}
            min={0}
            max={5}
            radius="xl"
          />
        </div>

        <Textarea
          label={t('books.fields.description')}
          value={valeurs.description}
          onChange={(event) => {
            mettreAJourChampTexte('description', event.currentTarget.value)
          }}
          minRows={6}
          radius="xl"
        />

        <FileInput
          label={t('books.fields.imageUpload')}
          placeholder={t('books.fields.imageUploadPlaceholder')}
          accept="image/jpeg,image/png,image/webp"
          clearable
          value={imageCouverture}
          onChange={onImageCouvertureChange}
          radius="xl"
        />

        <Button type="submit" radius="xl" color="forest" loading={estEnCoursCreation}>
          {collectionId ? t('books.createAndAdd') : t('books.createAction')}
        </Button>
      </Stack>
    </form>
  )
}

export default FormulaireSaisieLivre
