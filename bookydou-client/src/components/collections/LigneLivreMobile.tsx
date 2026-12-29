import { UnstyledButton } from '@mantine/core'
import { Check } from 'lucide-react'
import type { ComponentProps } from 'react'
import { useTranslation } from 'react-i18next'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import MicroCouvertureLivre from './MicroCouvertureLivre'

type LigneLivreMobileProps = {
  livre: CollectionLivreDto
  modeSelection: boolean
  selectionne: boolean
  gestes: Pick<ComponentProps<'button'>, 'onClick'>
}

function LigneLivreMobile({ livre, modeSelection, selectionne, gestes }: LigneLivreMobileProps) {
  const { t } = useTranslation()

  return (
    <li>
      <UnstyledButton
        className={`ligne-livre${selectionne ? ' ligne-livre-selectionnee' : ''}`}
        aria-pressed={modeSelection ? selectionne : undefined}
        {...gestes}
      >
        <span className="ligne-livre-couverture">
          <MicroCouvertureLivre livreId={livre.livreId} imageUrl={livre.imageUrl} titre={livre.titre} />
        </span>
        <span className="ligne-livre-textes">
          <span className="ligne-livre-titre">{livre.titre}</span>
          <span className="ligne-livre-auteur">{livre.auteurTexte}</span>
        </span>
        {livre.lu ? (
          <span className="ligne-livre-lu">
            <Check size={14} strokeWidth={2.6} aria-hidden="true" />
            {t('collectionDetail.read')}
          </span>
        ) : null}
        {modeSelection ? (
          <span className="ligne-livre-coche" aria-hidden="true">
            {selectionne ? <Check size={16} strokeWidth={3} /> : null}
          </span>
        ) : null}
      </UnstyledButton>
    </li>
  )
}

export default LigneLivreMobile
