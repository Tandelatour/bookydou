import { Button, Container, Flex, Group, Paper } from '@mantine/core'
import { LogIn, LogOut, User, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import {
  supprimerUtilisateurConnecte,
  useUtilisateurConnecte,
} from '../../services/sessionUtilisateur'

function EnteteSite() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const utilisateurConnecte = useUtilisateurConnecte()

  const deconnecterUtilisateur = () => {
    supprimerUtilisateurConnecte()
    void navigate('/', { replace: true })
  }

  return (
    <Paper component="header" radius={0} className="site-header">
      <Container size="xl" className="header-inner">
        <Flex justify="space-between" align="center" gap="md" wrap="wrap">
          <Link className="brand" to="/" aria-label={t('header.homeAriaLabel')}>
            <img src="/imageSite/LogoBookydouBanner.svg" alt={t('header.logoAlt')} />
          </Link>

          <Group gap="sm" className="header-actions">
            {utilisateurConnecte ? (
              <>
                <Button
                  component={Link}
                  to="/accueil-utilisateur"
                  variant="light"
                  color="forest"
                  className="header-button"
                  leftSection={<User size={18} aria-hidden="true" />}
                  radius="xl"
                  size="md"
                >
                  {t('header.connectedHome')}
                </Button>
                <Button
                  onClick={deconnecterUtilisateur}
                  variant="filled"
                  color="forest"
                  className="header-button"
                  leftSection={<LogOut size={18} aria-hidden="true" />}
                  radius="xl"
                  size="md"
                >
                  {t('header.signOut')}
                </Button>
              </>
            ) : (
              <>
                <Button
                  component={Link}
                  to="/inscription"
                  variant="light"
                  color="forest"
                  className="header-button"
                  leftSection={<UserPlus size={18} aria-hidden="true" />}
                  radius="xl"
                  size="md"
                >
                  {t('header.signUp')}
                </Button>
                <Button
                  component={Link}
                  to="/connexion"
                  variant="filled"
                  color="forest"
                  className="header-button"
                  leftSection={<LogIn size={18} aria-hidden="true" />}
                  radius="xl"
                  size="md"
                >
                  {t('header.signIn')}
                </Button>
              </>
            )}
          </Group>
        </Flex>
      </Container>
    </Paper>
  )
}

export default EnteteSite
