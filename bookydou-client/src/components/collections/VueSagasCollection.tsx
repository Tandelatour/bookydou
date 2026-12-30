import { Alert, Button, Chip, Stack, Text } from '@mantine/core'
import { CircleAlert, Copy, Share2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import type { CollectionDetailDto, CollectionLivreDto } from '../../dto/collections/CollectionDto'
import type { TomeSerieDto } from '../../dto/livres/SerieLivresDto'
import { useAffichageMobile } from '../../hooks/useAffichageMobile'
import { useSagasCollection } from '../../hooks/useSagasCollection'
import { ajouterLivresDansCollection } from '../../services/collections'
import '../../styles/sagas.css'
import { messageDepuisErreur } from '../../utils/erreurs'
import { convertirSuggestionEnLivre, preparerLivrePourApi } from '../../utils/livres'
import { listerNumerosManquants, resumerNumeros } from '../../utils/sagas'
import IndicateurChargement from '../public/IndicateurChargement'
import CarteSaga from './CarteSaga'
import { LigneLivreSaga } from './LigneTomeSaga'

type VueSagasCollectionProps = {
  collection: CollectionDetailDto
  livresFiltres: CollectionLivreDto[]
  onCollectionChange: (collection: CollectionDetailDto) => void
  peutModifier: boolean
}

// Bibliothèque rangée par saga : ce qu'on possède, ce qui manque, puis les livres qui n'appartiennent à aucune saga.
function VueSagasCollection({ collection, livresFiltres, onCollectionChange, peutModifier }: VueSagasCollectionProps) {
  const { t } = useTranslation()
  const naviguer = useNavigate()
  const estAffichageMobile = useAffichageMobile()
  const { sagas: resultat, cleEnVerification, estEnErreur } = useSagasCollection(collection)
  const [manquantsSeulement, setManquantsSeulement] = useState(false)
  const [ajoutsEnCours, setAjoutsEnCours] = useState<ReadonlySet<TomeSerieDto>>(new Set())
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [listeCopiee, setListeCopiee] = useState(false)

  if (!resultat) {
    return estEnErreur ? (
      <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">{t('sagas.loadError')}</Alert>
    ) : <IndicateurChargement />
  }

  const livresParId = new Map(collection.livres.map((livre) => [livre.livreId, livre]))
  const idsFiltres = new Set(livresFiltres.map((livre) => livre.livreId))
  const sagasFiltrees = resultat.sagas.filter((saga) => saga.livres.some(({ livreId }) => idsFiltres.has(livreId)))
  const sagasIncompletes = sagasFiltrees.filter((saga) => listerNumerosManquants(saga).length > 0)
  const sagasAffichees = manquantsSeulement ? sagasIncompletes : sagasFiltrees
  const livresHorsSaga = manquantsSeulement
    ? []
    : livresFiltres.filter((livre) => resultat.livresHorsSaga.includes(livre.livreId))
  const nombreManquants = sagasIncompletes.reduce((total, saga) => total + listerNumerosManquants(saga).length, 0)
  const peutPartager = estAffichageMobile && typeof navigator.share === 'function'

  function ouvrirLivre(livreId: number) {
    void naviguer(`/livres/${livreId}?collectionId=${collection.collectionId}`)
  }

  // Le tome reste « en cours » jusqu'à ce que la liste rechargée le montre parmi les livres présents.
  async function ajouterTome(tome: TomeSerieDto) {
    setMessageErreur(null)
    setAjoutsEnCours((tomes) => new Set(tomes).add(tome))
    try {
      onCollectionChange(await ajouterLivresDansCollection(
        collection.collectionId,
        [preparerLivrePourApi(convertirSuggestionEnLivre(tome.livre))],
      ))
    }
    catch (erreur) {
      setMessageErreur(messageDepuisErreur(erreur, t('books.addToCollectionError')))
      setAjoutsEnCours((tomes) => new Set([...tomes].filter((element) => element !== tome)))
    }
  }

  async function transmettreListe() {
    const texte = [
      t('sagas.listTitle'),
      '',
      ...sagasIncompletes.map((saga) => t('sagas.listLine', {
        nom: saga.nom,
        numeros: resumerNumeros(listerNumerosManquants(saga), t('sagas.rangeWord')),
        interpolation: { escapeValue: false },
      })),
    ].join('\n')

    try {
      if (peutPartager) {
        await navigator.share({ text: texte })
        return
      }
      await navigator.clipboard.writeText(texte)
      setListeCopiee(true)
      window.setTimeout(() => setListeCopiee(false), 2500)
    }
    catch (erreur) {
      // Refermer le panneau de partage sans choisir n'est pas une erreur.
      if (!(erreur instanceof DOMException && erreur.name === 'AbortError')) setMessageErreur(t('sagas.shareError'))
    }
  }

  return (
    <Stack gap="md" className="vue-sagas">
      <div className="vue-sagas-entete">
        <Text className="vue-sagas-bilan" role="status">
          {t('sagas.sagaCount', { count: sagasFiltrees.length })}
          {' · '}
          {t('sagas.missingCount', { count: nombreManquants })}
        </Text>
        {nombreManquants > 0 ? (
          <div className="vue-sagas-actions">
            <Chip checked={manquantsSeulement} onChange={setManquantsSeulement} color="forest" radius="xl" size="md">
              {t('sagas.missingOnly')}
            </Chip>
            <Button
              variant="light"
              color="forest"
              radius="xl"
              leftSection={peutPartager ? <Share2 size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              onClick={() => void transmettreListe()}
            >
              {t(listeCopiee ? 'sagas.copied' : peutPartager ? 'sagas.share' : 'sagas.copy')}
            </Button>
          </div>
        ) : null}
      </div>

      {messageErreur ? (
        <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">{messageErreur}</Alert>
      ) : null}

      {sagasAffichees.length > 0 ? (
        <ul className="vue-sagas-liste">
          {sagasAffichees.map((saga) => (
            <CarteSaga
              key={saga.cle}
              ajoutsEnCours={ajoutsEnCours}
              estEnVerification={saga.cle === cleEnVerification}
              livresParId={livresParId}
              onAjouterTome={peutModifier ? (tome) => void ajouterTome(tome) : undefined}
              onOuvrirLivre={ouvrirLivre}
              saga={saga}
            />
          ))}
        </ul>
      ) : null}

      {livresHorsSaga.length > 0 ? (
        <section>
          <Text component="h2" className="vue-sagas-titre-section">{t('sagas.otherBooks', { count: livresHorsSaga.length })}</Text>
          <ul className="serie-livres-tomes vue-sagas-autres">
            {livresHorsSaga.map((livre) => (
              <LigneLivreSaga key={livre.livreId} livre={livre} numero={null} onOuvrir={() => ouvrirLivre(livre.livreId)} />
            ))}
          </ul>
        </section>
      ) : null}

      {sagasAffichees.length + livresHorsSaga.length === 0 ? (
        <Text className="collection-detail-grille-vide">{t('collectionDetail.noTableResults')}</Text>
      ) : null}
    </Stack>
  )
}

export default VueSagasCollection
