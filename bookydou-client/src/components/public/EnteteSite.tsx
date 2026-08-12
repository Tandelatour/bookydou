import { Avatar, Button, Container, Flex, Group, Menu, Paper, UnstyledButton } from '@mantine/core'
import { User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import {
  useSessionUtilisateur,
  useUtilisateurConnecte,
} from '../../hooks/useSessionUtilisateur'
import { deconnecterUtilisateur } from '../../services/authentification'

function EnteteSite() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const utilisateurConnecte = useUtilisateurConnecte()
  const { definirUtilisateurConnecte, sessionChargee } = useSessionUtilisateur()
  const afficherActionsConnecte = sessionChargee && utilisateurConnecte !== null
  const imageProfilUrl = utilisateurConnecte?.imageProfilUrl ?? null

  const gererDeconnexion = async () => {
    await deconnecterUtilisateur()
    definirUtilisateurConnecte(null)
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
            {afficherActionsConnecte ? (
              <>
                <Button
                  component={Link}
                  to="/mes-collections"
                  variant="subtle"
                  color="forest"
                  className="header-button header-button-secondaire"
                  radius="xl"
                  size="md"
                >
                  {t('header.connectedHome')}
                </Button>
                <Button
                  component={Link}
                  to="/livres/ajout"
                  variant="subtle"
                  color="forest"
                  className="header-button header-button-primaire"
                  radius="xl"
                  size="md"
                >
                  {t('header.addBook')}
                </Button>
                <Menu
                  shadow="lg"
                  width={220}
                  position="bottom-end"
                  offset={8}
                  withinPortal={false}
                >
                  <Menu.Target>
                    <UnstyledButton
                      className="header-avatar-bouton"
                      aria-label={t('header.account')}
                    >
                      <Avatar
                        src={imageProfilUrl}
                        alt={t('header.account')}
                        radius="xl"
                        size={46}
                        className="header-avatar"
                      >
                        <span className="header-avatar-icone" aria-hidden="true">
                          <User size={18} strokeWidth={2.1} />
                        </span>
                      </Avatar>
                    </UnstyledButton>
                  </Menu.Target>

                  <Menu.Dropdown className="header-menu-dropdown">
                    <Menu.Label>{utilisateurConnecte?.login}</Menu.Label>
                    <Menu.Item
                      component={Link}
                      to="/profil"
                      className="header-menu-item"
                    >
                      {t('header.profile')}
                    </Menu.Item>
                    <Menu.Item
                      className="header-menu-item"
                      color="red"
                      onClick={() => void gererDeconnexion()}
                    >
                      {t('header.signOut')}
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </>
            ) : (
              <>
                <Button
                  component={Link}
                  to="/inscription"
                  variant="subtle"
                  color="forest"
                  className="header-button header-button-secondaire"
                  radius="xl"
                  size="md"
                >
                  {t('header.signUp')}
                </Button>
                <Button
                  component={Link}
                  to="/connexion"
                  variant="subtle"
                  color="forest"
                  className="header-button header-button-primaire"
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
