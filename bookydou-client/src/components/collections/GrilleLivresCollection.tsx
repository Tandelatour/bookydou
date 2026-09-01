import { Button, Checkbox, Group, Paper, Stack, Text } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from '../livres/CouvertureLivre'

type GrilleLivresCollectionProps = {
  collectionId: number
  livres: CollectionLivreDto[]
  onLectureChange: (livreId: number, lu: boolean) => void
  tailleCartes: 'petite' | 'moyenne'
  tailleTexte: 'normale' | 'grande'
  peutModifier?: boolean
}

function GrilleLivresCollection({
  collectionId,
  livres,
  onLectureChange,
  tailleCartes,
  tailleTexte,
  peutModifier = true,
}: GrilleLivresCollectionProps) {
  const { t } = useTranslation()
  const formatCompact = tailleCartes === 'petite'

  return (
    <div className={`collection-detail-grille collection-detail-grille-${tailleCartes} collection-detail-grille-texte-${tailleTexte}`}>
      {livres.map((livre) => (
        <Paper
          key={livre.livreId}
          className={`espace-utilisateur-carte collection-detail-carte-livre collection-detail-carte-livre-${tailleCartes}`}
          radius="xl"
          p={formatCompact ? 'md' : 'lg'}
        >
          <Stack gap={formatCompact ? 'sm' : 'md'}>
            <CouvertureLivre
              format={formatCompact ? 'standard' : 'medium'}
              imageUrl={livre.imageUrl}
              titre={livre.titre}
            />

            <Stack gap={formatCompact ? 4 : 'xs'}>
              <Text component="h3" className="collection-detail-carte-titre">
                {livre.titre}
              </Text>
              <Text className="collection-detail-carte-auteur">{livre.auteurTexte}</Text>
              {formatCompact ? (
                <Text className="collection-detail-carte-meta">
                  {livre.editeur || t('bookDetail.notProvided')}
                  {livre.tome ? ` / ${livre.tome}` : ''}
                  {' / '}
                  {extraireAnneePublication(livre.datePublication) || t('bookDetail.notProvided')}
                </Text>
              ) : null}
            </Stack>

            <Group justify="space-between" align="center" gap="xs" className="collection-detail-carte-actions">
              <Button
                component={Link}
                to={`/livres/${livre.livreId}?collectionId=${collectionId}`}
                radius="xl"
                size="sm"
                variant={formatCompact ? 'subtle' : 'light'}
                color="forest"
              >
                {t('collectionDetail.openBook')}
              </Button>
              <Checkbox
                checked={livre.lu}
                size={formatCompact ? 'xs' : 'sm'}
                label={livre.lu ? t('collectionDetail.read') : t('collectionDetail.unread')}
                disabled={!peutModifier}
                onChange={(event) => {
                  onLectureChange(livre.livreId, event.currentTarget.checked)
                }}
              />
            </Group>
          </Stack>
        </Paper>
      ))}
    </div>
  )
}

export default GrilleLivresCollection
