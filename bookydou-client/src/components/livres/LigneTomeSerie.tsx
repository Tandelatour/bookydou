import { Checkbox } from '@mantine/core'
import { Check, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import { useGlissementTome } from '../../hooks/useGlissementTome'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'

type LigneTomeSerieProps = {
  estCoche: boolean
  onCocher: (cocher: boolean) => void
  tome: TomeSerieDto
}

function LigneTomeSerie({ estCoche, onCocher, tome }: LigneTomeSerieProps) {
  const { t } = useTranslation()
  const estPresent = tome.livreIdDansCollection !== null
  const glissement = useGlissementTome(!estPresent, estCoche, onCocher)
  const details = [tome.livre.editeur, extraireAnneePublication(tome.livre.datePublication)].filter(Boolean).join(' · ')

  return (
    <li className="serie-livres-ligne">
      <span className={`serie-livres-glissement${estCoche ? ' serie-livres-glissement-retrait' : ''}`} aria-hidden="true">
        {estCoche ? <X size={22} /> : <Check size={22} />}
      </span>
      <label className={`serie-livres-tome${estPresent ? ' serie-livres-tome-present' : ''}`} {...glissement}>
        <Checkbox
          color="forest"
          size="md"
          checked={estPresent || estCoche}
          disabled={estPresent}
          onChange={(event) => onCocher(event.currentTarget.checked)}
        />
        <CouvertureLivre format="compact" imageUrl={tome.livre.imageUrl} titre={t('bookDetail.tomeValue', { tome: tome.numero })} />
        <span className="serie-livres-tome-corps">
          <span className="serie-livres-tome-numero">{t('bookDetail.tomeValue', { tome: tome.numero })}</span>
          {tome.titre ? <span className="serie-livres-tome-titre">{tome.titre}</span> : null}
          <span className="serie-livres-tome-details">
            {estPresent ? t('books.series.alreadyOwned') : details}
          </span>
        </span>
      </label>
    </li>
  )
}

export default LigneTomeSerie
