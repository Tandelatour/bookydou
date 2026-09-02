import { Center } from '@mantine/core'
import { BookOpen } from 'lucide-react'
import '../../styles/ecran-chargement.css'

function EcranChargement() {
  return (
    <Center className="ecran-chargement" aria-label="Chargement en cours" role="status">
      <div className="ecran-chargement-animation" aria-hidden="true">
        <BookOpen className="ecran-chargement-livre" size={36} strokeWidth={1.5} />
        <div className="ecran-chargement-points">
          <span />
          <span />
          <span />
        </div>
      </div>
    </Center>
  )
}

export default EcranChargement
