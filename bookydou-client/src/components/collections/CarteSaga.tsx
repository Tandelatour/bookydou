import { Loader, Paper } from '@mantine/core'
import { Check, ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { SagaCollectionDto } from '../../dto/collections/SagasCollectionDto'
import type { TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import { compterTomesPresents, listerNumerosManquants, resumerNumeros } from '../../utils/sagas'
import { LigneLivreSaga, LigneTomeManquant } from './LigneTomeSaga'

type CarteSagaProps = {
  ajoutsEnCours: ReadonlySet<TomeSerieDto>
  estEnVerification: boolean
  livresParId: ReadonlyMap<number, CollectionLivreDto>
  onAjouterTome?: (tome: TomeSerieDto) => void
  onOuvrirLivre: (livreId: number) => void
  saga: SagaCollectionDto
}

function CarteSaga({ ajoutsEnCours, estEnVerification, livresParId, onAjouterTome, onOuvrirLivre, saga }: CarteSagaProps) {
  const { t } = useTranslation()
  const [estOuverte, setEstOuverte] = useState(false)
  const identifiantListe = useId()
  const nombrePresents = compterTomesPresents(saga)
  const numerosManquants = listerNumerosManquants(saga)
  const estComplete = saga.etat === 'Trouvee' && numerosManquants.length === 0

  function decrireVerification(): string {
    if (estEnVerification) return t('sagas.checking')
    if (saga.etat === 'Introuvable') return t('sagas.notFound')
    return t(saga.tomesManquants.length > 0 ? 'sagas.partial' : 'sagas.toCheck')
  }

  function decrireEtat() {
    if (estComplete) {
      return <span className="saga-complete"><Check size={14} strokeWidth={2.6} aria-hidden="true" />{t('sagas.complete')}</span>
    }
    return (
      <>
        {numerosManquants.length > 0 ? (
          <span className="saga-manquants">
            {t('sagas.missingNumbers', { count: numerosManquants.length, numeros: resumerNumeros(numerosManquants, t('sagas.rangeWord')) })}
          </span>
        ) : null}
        {saga.etat === 'Trouvee' ? null : (
          <span className="serie-livres-compte">
            {estEnVerification ? <Loader size={12} color="forest" mr={6} /> : null}
            {decrireVerification()}
          </span>
        )}
      </>
    )
  }

  const lignes = [
    ...saga.livres.flatMap(({ livreId, numero }) => {
      const livre = livresParId.get(livreId)
      return livre ? [{
        numero: numero ?? Number.MAX_SAFE_INTEGER,
        element: <LigneLivreSaga key={`livre-${livreId}`} livre={livre} numero={numero} onOuvrir={() => onOuvrirLivre(livreId)} />,
      }] : []
    }),
    ...saga.tomesManquants.map((tome) => ({
      numero: tome.numero,
      element: (
        <LigneTomeManquant
          key={`tome-${tome.numero}`}
          tome={tome}
          ajoutEnCours={ajoutsEnCours.has(tome)}
          onAjouter={onAjouterTome ? () => onAjouterTome(tome) : undefined}
        />
      ),
    })),
  ].sort((premiere, seconde) => premiere.numero - seconde.numero)

  return (
    <Paper component="li" className="serie-livres" radius="lg" withBorder>
      <div className="serie-livres-entete">
        <button
          type="button"
          className="serie-livres-bouton"
          aria-expanded={estOuverte}
          aria-controls={estOuverte ? identifiantListe : undefined}
          onClick={() => setEstOuverte((ouverte) => !ouverte)}
        >
          <ChevronDown size={20} aria-hidden="true" className={estOuverte ? 'serie-livres-chevron-ouvert' : undefined} />
          <span className="saga-resume">
            <span className="serie-livres-nom">{saga.nom}</span>
            <span className="serie-livres-compte">
              {saga.etat === 'Trouvee'
                ? t('sagas.ownedCount', { count: nombrePresents + numerosManquants.length, presents: nombrePresents })
                : t('sagas.ownedOnly', { count: nombrePresents })}
            </span>
            {decrireEtat()}
          </span>
        </button>
      </div>
      {estOuverte ? (
        <>
          <ul id={identifiantListe} className="serie-livres-tomes">{lignes.map((ligne) => ligne.element)}</ul>
          {saga.numerosSansFiche.length > 0 && saga.etat === 'Trouvee' ? (
            <p className="serie-livres-numeros-absents">
              {t('books.series.missingNumbers', {
                count: saga.numerosSansFiche.length,
                numeros: resumerNumeros(saga.numerosSansFiche, t('sagas.rangeWord')),
              })}
            </p>
          ) : null}
        </>
      ) : null}
    </Paper>
  )
}

export default CarteSaga
