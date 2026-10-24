import { Button, Collapse, FileInput, Group, NumberInput, Paper, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'
import { ChevronDown } from 'lucide-react'
import { useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import type { CreerLivreDto } from '../../dto/livres/LivreDto'
import { extraireAnneePublication, remplacerAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'

type FormulaireSaisieLivreProps = {
  collectionId: string | null
  estEnCoursCreation: boolean
  estPreRempli: boolean
  imageCouverture: File | null
  onImageCouvertureChange: (image: File | null) => void
  onSoumettre: (continuer: boolean) => Promise<void>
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
  const [detailsOuverts, setDetailsOuverts] = useState(false)
  const continuerApresAjoutRef = useRef(false)
  const anneePublication = extraireAnneePublication(valeurs.datePublication)

  function mettreAJourChampTexte(cle: keyof CreerLivreDto, valeur: string) {
    onValeursChange((precedentes) => ({ ...precedentes, [cle]: valeur }))
  }

  function champTexte(cle: keyof CreerLivreDto, libelle: string, obligatoire = false) {
    return (
      <TextInput
        label={libelle}
        value={String(valeurs[cle] ?? '')}
        onChange={(event) => {
          mettreAJourChampTexte(cle, event.currentTarget.value)
        }}
        radius="xl"
        required={obligatoire}
      />
    )
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void onSoumettre(continuerApresAjoutRef.current)
      }}
    >
      <Stack gap="md">
        <Title order={2} className="espace-utilisateur-titre">
          {t('books.manualTitle')}
        </Title>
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
          {champTexte('titre', t('books.fields.titre'), true)}
          {champTexte('auteurTexte', t('books.fields.auteurTexte'), true)}
          {champTexte('tome', t('books.fields.tome'))}
          {champTexte('isbn', t('books.fields.isbnOptional'))}
        </div>

        <FileInput
          label={t('books.fields.imageUpload')}
          placeholder={t('books.fields.imageUploadPlaceholder')}
          accept="image/jpeg,image/png,image/webp"
          clearable
          value={imageCouverture}
          onChange={onImageCouvertureChange}
          radius="xl"
        />

        <Button
          variant="subtle"
          color="forest"
          radius="xl"
          className="ajout-livre-bouton-details"
          rightSection={<ChevronDown size={16} aria-hidden="true" className={detailsOuverts ? 'ajout-livre-chevron-ouvert' : undefined} />}
          aria-expanded={detailsOuverts}
          onClick={() => setDetailsOuverts((ouverts) => !ouverts)}
        >
          {t('books.moreDetails')}
        </Button>

        <Collapse expanded={detailsOuverts}>
          <Stack gap="md">
            <div className="ajout-livre-formulaire-grille">
              {champTexte('editeur', t('books.fields.editeur'))}
              {champTexte('editionNom', t('books.fields.editionNom'))}
              <NumberInput
                label={t('books.fields.anneePublication')}
                value={anneePublication ? Number(anneePublication) : ''}
                onChange={(valeur) => {
                  onValeursChange((precedentes) => ({
                    ...precedentes,
                    datePublication: remplacerAnneePublication(precedentes.datePublication, typeof valeur === 'number' ? valeur : null),
                  }))
                }}
                min={0}
                max={9999}
                allowDecimal={false}
                allowNegative={false}
                hideControls
                radius="xl"
              />
              <NumberInput
                label={t('books.fields.note')}
                value={valeurs.note ?? ''}
                onChange={(valeur) => {
                  onValeursChange((precedentes) => ({
                    ...precedentes,
                    note: typeof valeur === 'number' ? valeur : null,
                  }))
                }}
                min={0}
                max={5}
                radius="xl"
              />
            </div>
            {champTexte('imageUrl', t('books.fields.imageUrl'))}
            <Textarea
              label={t('books.fields.description')}
              value={valeurs.description}
              onChange={(event) => {
                mettreAJourChampTexte('description', event.currentTarget.value)
              }}
              minRows={4}
              autosize
              radius="xl"
            />
          </Stack>
        </Collapse>

        <Group className="ajout-livre-actions-selection">
          <Button
            type="submit"
            radius="xl"
            color="forest"
            loading={estEnCoursCreation}
            onClick={() => {
              continuerApresAjoutRef.current = false
            }}
          >
            {collectionId ? t('books.createAndAdd') : t('books.createAction')}
          </Button>
          {collectionId ? (
            <Button
              type="submit"
              radius="xl"
              variant="light"
              color="forest"
              disabled={estEnCoursCreation}
              onClick={() => {
                continuerApresAjoutRef.current = true
              }}
            >
              {t('books.addAndContinue')}
            </Button>
          ) : null}
        </Group>
      </Stack>
    </form>
  )
}

export default FormulaireSaisieLivre
