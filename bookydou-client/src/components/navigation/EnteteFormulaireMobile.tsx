import { UnstyledButton } from '@mantine/core'
import { ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

type EnteteFormulaireMobileProps = {
  titre: string
  lienRetour: string
}

// La barre basse est masquée pendant une saisie : le retour se fait depuis l'en-tête.
function EnteteFormulaireMobile({ titre, lienRetour }: EnteteFormulaireMobileProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const pageOuverteDepuisApplication = (window.history.state as { idx?: number } | null)?.idx

  return (
    <>
      <UnstyledButton
        className="entete-formulaire-retour"
        aria-label={t('formulaire.back')}
        onClick={() => {
          if (pageOuverteDepuisApplication) void navigate(-1)
          else void navigate(lienRetour, { replace: true })
        }}
      >
        <ChevronLeft size={24} aria-hidden="true" />
      </UnstyledButton>
      <h1 className="entete-formulaire-titre">{titre}</h1>
    </>
  )
}

export default EnteteFormulaireMobile
