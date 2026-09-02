import { Avatar, Box, Button, Container, Flex, Group, Menu, UnstyledButton, useComputedColorScheme } from '@mantine/core'
import { BookOpen, LogOut, User, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  useSessionUtilisateur,
  useUtilisateurConnecte,
} from '../../hooks/useSessionUtilisateur'
import { deconnecterUtilisateur } from '../../services/authentification'
import { invaliderCacheCollections } from '../../services/collections'
import PanneauInvitations from '../profil/PanneauInvitations'

function EnteteSite() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const utilisateurConnecte = useUtilisateurConnecte()
  const themeActif = useComputedColorScheme('light')
  const { definirUtilisateurConnecte, sessionChargee } = useSessionUtilisateur()
  const afficherActionsConnecte = sessionChargee && utilisateurConnecte !== null
  const afficherAjoutLivreGlobal = !/^\/collections\/\d+(\/|$)/.test(location.pathname)
  const imageProfilUrl = utilisateurConnecte?.imageProfilUrl ?? null
  const logoUrl = themeActif === 'dark'
    ? '/imageSite/LogoBookydouBannerSombre.svg'
    : '/imageSite/LogoBookydouBanner.svg'

  const gererDeconnexion = async () => {
    await deconnecterUtilisateur()
    invaliderCacheCollections()
    definirUtilisateurConnecte(null)
    void navigate('/', { replace: true })
  }

  return (
    <Box component="header" className="site-header">
      <Container fluid className="header-inner">
        <Flex justify="space-between" align="center" gap="md" wrap="wrap">
          <Link
            className="brand"
            to={afficherActionsConnecte ? '/accueil-utilisateur' : '/'}
            aria-label={t('header.homeAriaLabel')}
          >
            <img src={logoUrl} alt={t('header.logoAlt')} />
          </Link>

          <Group gap="sm" className="header-actions">
            {afficherActionsConnecte ? (
              <>
                <span className="header-actions-connecte">
                {afficherAjoutLivreGlobal ? <Button
                  component={Link}
                  to="/accueil-utilisateur"
                  variant="subtle"
                  color="forest"
                  className="header-button header-button-secondaire"
                  radius="xl"
                  size="md"
                >
                  {t('header.myLibrary')}
                </Button> : null}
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
                </span>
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
                      leftSection={<UserRound size={17} aria-hidden="true" />}
                    >
                      {t('header.profile')}
                    </Menu.Item>
                    <Menu.Item
                      component={Link}
                      to="/collections/gestion"
                      className="header-menu-item"
                      leftSection={<BookOpen size={17} aria-hidden="true" />}
                    >
                      {t('header.collections')}
                    </Menu.Item>
                    <PanneauInvitations />
                    <Menu.Item
                      className="header-menu-item"
                      color="red"
                      leftSection={<LogOut size={17} aria-hidden="true" />}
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
    </Box>
  )
}

export default EnteteSite
