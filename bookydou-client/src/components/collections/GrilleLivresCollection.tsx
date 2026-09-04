import { Paper, Text } from '@mantine/core'
import { useNavigate } from 'react-router-dom'
import type { CollectionLivreDto } from '../../dto/collections/CollectionDto'

type GrilleLivresCollectionProps = {
  collectionId: number
  livres: CollectionLivreDto[]
  tailleCartes: 'petite' | 'moyenne'
  tailleTexte: 'normale' | 'grande'
}

function GrilleLivresCollection({
  collectionId,
  livres,
  tailleCartes,
  tailleTexte,
}: GrilleLivresCollectionProps) {
  const naviguer = useNavigate()

  function ouvrirLivre(livreId: number) {
    naviguer(`/livres/${livreId}?collectionId=${collectionId}`)
  }

  return (
    <div className={`collection-detail-grille collection-detail-grille-${tailleCartes} collection-detail-grille-texte-${tailleTexte}`}>
      {livres.map((livre) => (
        <Paper
          key={livre.livreId}
          className={`espace-utilisateur-carte collection-detail-carte-livre collection-detail-carte-livre-${tailleCartes}`}
          radius="xl"
          role="link"
          tabIndex={0}
          aria-label={livre.titre}
          onDoubleClick={() => ouvrirLivre(livre.livreId)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              ouvrirLivre(livre.livreId)
            }
          }}
        >
          {livre.imageUrl ? (
            <img
              className="collection-detail-carte-image"
              src={livre.imageUrl}
              alt=""
              loading="lazy"
              decoding="async"
              onError={(event) => {
                event.currentTarget.style.display = 'none'
              }}
            />
          ) : null}
          <div className="collection-detail-carte-contenu">
            <Text component="h3" className="collection-detail-carte-titre">
              {livre.titre}
            </Text>
            <Text className="collection-detail-carte-auteur">{livre.auteurTexte}</Text>
          </div>
        </Paper>
      ))}
    </div>
  )
}

export default GrilleLivresCollection
