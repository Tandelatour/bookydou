import { Checkbox } from '@mantine/core'
import { Check, Trash2, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import { useGlissementTome } from '../../hooks/useGlissementTome'
import { extraireAnneePublication } from '../../utils/livres'
import CouvertureLivre from './CouvertureLivre'

type LigneTomeSerieProps = {
  estARetirer: boolean
  estCoche: boolean
  onCocher: (cocher: boolean) => void
  peutRetirer: boolean
  tome: TomeSerieDto
}

function LigneTomeSerie({ estARetirer, estCoche, onCocher, peutRetirer, tome }: LigneTomeSerieProps) {
  const { t } = useTranslation()
  const estPresent = tome.livreIdDansCollection !== null
  const glissement = useGlissementTome(!estPresent || peutRetirer, estPresent, onCocher)
  const details = [tome.livre.editeur, extraireAnneePublication(tome.livre.datePublication)].filter(Boolean).join(' · ')

  function decrireEtat(): string {
    if (estARetirer) {
      return t('books.series.toRemove')
    }
    return estPresent ? t('books.series.alreadyOwned') : details
  }

  return (
    <li className={`serie-livres-ligne${estPresent ? ' serie-livres-ligne-presente' : ''}`}>
      <span className="serie-livres-glissement" aria-hidden="true">
        <Check size={22} />
        {estPresent ? <Trash2 size={22} /> : <X size={22} />}
      </span>
      <label className={`serie-livres-tome${estPresent ? ' serie-livres-tome-present' : ''}${estARetirer ? ' serie-livres-tome-a-retirer' : ''}`} {...glissement}>
        <Checkbox
          color="forest"
          size="md"
          checked={estPresent ? !estARetirer : estCoche}
          disabled={estPresent && !estARetirer}
          onChange={(event) => onCocher(event.currentTarget.checked)}
        />
        <CouvertureLivre format="compact" imageUrl={tome.livre.imageUrl} titre={t('bookDetail.tomeValue', { tome: tome.numero })} />
        <span className="serie-livres-tome-corps">
          <span className="serie-livres-tome-numero">{t('bookDetail.tomeValue', { tome: tome.numero })}</span>
          {tome.titre ? <span className="serie-livres-tome-titre">{tome.titre}</span> : null}
          <span className="serie-livres-tome-details">
            {decrireEtat()}
          </span>
        </span>
      </label>
    </li>
  )
}

export default LigneTomeSerie
