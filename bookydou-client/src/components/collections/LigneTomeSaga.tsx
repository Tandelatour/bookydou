import { Button } from '@mantine/core'
import { Check, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import CouvertureLivre from '../livres/CouvertureLivre'

type LigneLivreSagaProps = {
  livre: CollectionLivreDto
  numero: number | null
  onOuvrir: () => void
}

export function LigneLivreSaga({ livre, numero, onOuvrir }: LigneLivreSagaProps) {
  const { t } = useTranslation()
  const libelleTome = numero === null ? null : t('bookDetail.tomeValue', { tome: numero })

  return (
    <li>
      <button type="button" className="saga-tome saga-tome-present" onClick={onOuvrir}>
        <CouvertureLivre format="compact" imageUrl={livre.imageUrl} titre={libelleTome ?? livre.titre} />
        <span className="serie-livres-tome-corps">
          {libelleTome ? <span className="serie-livres-tome-numero">{libelleTome}</span> : null}
          <span className="serie-livres-tome-titre">{livre.titre}</span>
          {numero === null ? <span className="serie-livres-tome-details">{livre.auteurTexte}</span> : null}
        </span>
        {livre.lu ? (
          <span className="ligne-livre-lu">
            <Check size={14} strokeWidth={2.6} aria-hidden="true" />
            {t('collectionDetail.read')}
          </span>
        ) : null}
      </button>
    </li>
  )
}

type LigneTomeManquantProps = {
  ajoutEnCours: boolean
  onAjouter?: () => void
  tome: TomeSerieDto
}

export function LigneTomeManquant({ ajoutEnCours, onAjouter, tome }: LigneTomeManquantProps) {
  const { t } = useTranslation()
  const libelleTome = t('bookDetail.tomeValue', { tome: tome.numero })

  return (
    <li>
      <div className="saga-tome saga-tome-manquant">
        <CouvertureLivre format="compact" imageUrl={tome.livre.imageUrl} titre={libelleTome} />
        <span className="serie-livres-tome-corps">
          <span className="serie-livres-tome-numero">{libelleTome}</span>
          {tome.titre ? <span className="serie-livres-tome-titre">{tome.titre}</span> : null}
          <span className="saga-tome-absence">{t('sagas.missing')}</span>
        </span>
        {onAjouter ? (
          <Button
            className="saga-tome-ajout"
            variant="light"
            color="forest"
            radius="xl"
            leftSection={<Plus size={16} aria-hidden="true" />}
            loading={ajoutEnCours}
            aria-label={t('sagas.addTome', { tome: libelleTome })}
            onClick={onAjouter}
          >
            {t('sagas.add')}
          </Button>
        ) : null}
      </div>
    </li>
  )
}
