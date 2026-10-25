import { ActionIcon, Button } from '@mantine/core'
import { RefreshCw, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMiseAJourPwaDisponible } from '../../hooks/useMiseAJourPwa'
import { appliquerMiseAJourPwa } from '../../services/pwa/miseAJourPwa'

function BandeauMiseAJourPwa() {
  const { t } = useTranslation()
  const miseAJourDisponible = useMiseAJourPwaDisponible()
  const [masque, setMasque] = useState(false)
  const [miseAJourEnCours, setMiseAJourEnCours] = useState(false)

  if (!miseAJourDisponible || masque) return null

  return (
    <div className="bandeau-mise-a-jour" role="status">
      <RefreshCw size={20} aria-hidden="true" className="bandeau-mise-a-jour-icone" />
      <span className="bandeau-mise-a-jour-texte">{t('pwaUpdate.message')}</span>
      <Button
        color="forest"
        radius="xl"
        size="sm"
        loading={miseAJourEnCours}
        onClick={() => {
          setMiseAJourEnCours(true)
          appliquerMiseAJourPwa()
        }}
      >
        {t('pwaUpdate.update')}
      </Button>
      <ActionIcon variant="subtle" color="dark" radius="xl" size={36} aria-label={t('pwaUpdate.later')} onClick={() => setMasque(true)}>
        <X size={18} aria-hidden="true" />
      </ActionIcon>
    </div>
  )
}

export default BandeauMiseAJourPwa
