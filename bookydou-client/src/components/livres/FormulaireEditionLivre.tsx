import { Accordion, Alert, Button, SimpleGrid, Stack, Textarea, TextInput } from '@mantine/core'
import { CircleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ModifierLivreDto } from '../../dto/livres/LivreDto'
import { useAffichageMobile } from '../../hooks/useAffichageMobile'
import type { useEditionLivre } from '../../hooks/useEditionLivre'
import CouvertureModifiable from './CouvertureModifiable'
import InterrupteurLecture from './InterrupteurLecture'
import NoteLivre from './NoteLivre'

type FormulaireEditionLivreProps = {
  livreId: number
  edition: ReturnType<typeof useEditionLivre>
  onEnregistrer: () => void
}

function FormulaireEditionLivre({ livreId, edition, onEnregistrer }: FormulaireEditionLivreProps) {
  const { t } = useTranslation()
  const estAffichageMobile = useAffichageMobile()
  const { fiche, lu, note } = edition.saisie

  const champ = (nom: keyof ModifierLivreDto) => ({
    label: t(`books.fields.${nom}`),
    value: fiche[nom],
    onChange: (evenement: { currentTarget: { value: string } }) => edition.changerChamp(nom, evenement.currentTarget.value),
    radius: 'md' as const,
  })

  return (
    <form
      className="formulaire-fixe"
      onSubmit={(evenement) => {
        evenement.preventDefault()
        onEnregistrer()
      }}
    >
      <Stack gap="md">
        <CouvertureModifiable
          livreId={livreId}
          titre={fiche.titre}
          auteur={fiche.auteurTexte}
          imageUrl={fiche.imageUrl}
          imageChoisie={edition.imageCouverture}
          onImageChoisie={edition.setImageCouverture}
        />
        <TextInput {...champ('titre')} required />
        <TextInput {...champ('auteurTexte')} required />
        <SimpleGrid cols={2} spacing="sm">
          <TextInput {...champ('editeur')} />
          <TextInput {...champ('editionNom')} />
        </SimpleGrid>
        <Accordion multiple defaultValue={estAffichageMobile ? [] : ['complements', 'lecture']} className="formulaire-sections">
          <Accordion.Item value="complements">
            <Accordion.Control>{t('bookEdit.moreSection')}</Accordion.Control>
            <Accordion.Panel>
              <Stack gap="md">
                <SimpleGrid cols={2} spacing="sm">
                  <TextInput {...champ('tome')} />
                  <TextInput {...champ('datePublication')} />
                </SimpleGrid>
                <Textarea {...champ('description')} autosize minRows={5} maxRows={14} />
                <TextInput {...champ('imageUrl')} />
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item value="lecture">
            <Accordion.Control>{t('bookEdit.readingSection')}</Accordion.Control>
            <Accordion.Panel>
              <Stack gap="sm">
                {lu !== null ? <InterrupteurLecture lu={lu} onChange={edition.changerLecture} /> : null}
                <NoteLivre note={note} onNoter={edition.changerNote} />
              </Stack>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </Stack>
      <div className="formulaire-fixe-actions">
        {edition.messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="md" variant="light">
            {edition.messageErreur}
          </Alert>
        ) : null}
        <Button type="submit" radius="xl" color="forest" fullWidth loading={edition.enregistrementEnCours}>
          {t('formulaire.save')}
        </Button>
      </div>
    </form>
  )
}

export default FormulaireEditionLivre
