import { Checkbox } from '@mantine/core'
import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import { useGlissementAjout } from '../../hooks/useGlissementAjout'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'

type LigneTomeSerieProps = {
  estCoche: boolean
  estEnAjout: boolean
  onAjouter: () => void
  onCocher: (cocher: boolean) => void
  tome: TomeSerieDto
}

function LigneTomeSerie({ estCoche, estEnAjout, onAjouter, onCocher, tome }: LigneTomeSerieProps) {
  const { t } = useTranslation()
  const estPresent = tome.livreIdDansCollection !== null
  const estVerrouille = estPresent || estEnAjout
  const glissement = useGlissementAjout(!estVerrouille, onAjouter)
  const details = [tome.livre.editeur, extraireAnneePublication(tome.livre.datePublication)].filter(Boolean).join(' · ')

  return (
    <li className="serie-livres-ligne">
      <span className="serie-livres-glissement" aria-hidden="true">
        <Plus size={22} />
      </span>
      <label className={`serie-livres-tome${estVerrouille ? ' serie-livres-tome-present' : ''}`} {...glissement}>
        <Checkbox
          color="forest"
          size="md"
          checked={estVerrouille || estCoche}
          disabled={estVerrouille}
          onChange={(event) => onCocher(event.currentTarget.checked)}
        />
        <CouvertureLivre format="compact" imageUrl={tome.livre.imageUrl} titre={t('bookDetail.tomeValue', { tome: tome.numero })} />
        <span className="serie-livres-tome-corps">
          <span className="serie-livres-tome-numero">{t('bookDetail.tomeValue', { tome: tome.numero })}</span>
          {tome.titre ? <span className="serie-livres-tome-titre">{tome.titre}</span> : null}
          <span className="serie-livres-tome-details">
            {estPresent ? t('books.series.alreadyOwned') : estEnAjout ? t('books.series.adding') : details}
          </span>
        </span>
      </label>
    </li>
  )
}

export default LigneTomeSerie
