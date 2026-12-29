import { ActionIcon, Avatar, Box, Button, Container, Flex, Group, Menu, Text, UnstyledButton, useComputedColorScheme } from '@mantine/core'
import { BookOpen, LogOut, MessageSquarePlus, User, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAffichageMobile } from '../../hooks/useAffichageMobile'
import { useMasquageEnteteDefilement } from '../../hooks/useMasquageEnteteDefilement'
import {
  useSessionUtilisateur,
  useUtilisateurConnecte,
} from '../../hooks/useSessionUtilisateur'
import { useSourceImage } from '../../hooks/useSourceImage'
import { deconnecterUtilisateur } from '../../services/authentification'
import { invaliderCacheCollections } from '../../services/collections'
import { prechargerProfilView } from '../../utils/chargementVues'
import PanneauInvitations from '../profil/PanneauInvitations'
import MenuInformationsMobile from '../navigation/MenuInformationsMobile'
import LiensInformationsSite from '../navigation/LiensInformationsSite'

type EnteteSiteProps = {
  contenuMobile?: ReactNode
}

function EnteteSite({ contenuMobile }: EnteteSiteProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const utilisateurConnecte = useUtilisateurConnecte()
  const themeActif = useComputedColorScheme('light')
  const { definirUtilisateurConnecte, sessionChargee } = useSessionUtilisateur()
  const afficherActionsConnecte = sessionChargee && utilisateurConnecte !== null
  const afficherAjoutLivreGlobal = !/^\/collections\/\d+(\/|$)/.test(location.pathname)
  const imageProfilUrl = useSourceImage(utilisateurConnecte?.imageProfilUrl)
  const logoUrl = themeActif === 'dark'
    ? '/imageSite/LogoBookydouBannerSombre.svg'
    : '/imageSite/LogoBookydouBanner.svg'
  const estEcranFormulaire = /^\/(connexion|inscription|livres\/ajout|livres\/\d+\/modifier|collections\/(nouvelle|\d+\/modifier))/.test(location.pathname)
  // Dans une collection, son nom sert déjà de titre : l'en-tête n'en répète pas un autre.
  const estDetailCollection = /^\/collections\/\d+\/?$/.test(location.pathname)
  const titreMobile = estDetailCollection
    ? null
    : location.pathname.startsWith('/connexion')
    ? t('header.signIn')
    : location.pathname.startsWith('/inscription')
      ? t('header.signUp')
      : location.pathname.startsWith('/profil')
    ? t('header.profile')
    : location.pathname.startsWith('/collections')
      ? t('header.collections')
      : location.pathname.startsWith('/livres')
        ? location.pathname === '/livres/ajout' ? t('header.addBook') : t('header.book')
        : location.pathname.startsWith('/administration') ? t('administration.title')
        : afficherActionsConnecte ? t('header.mobileLibrary') : null
  const [menuProfilOuvert, definirMenuProfilOuvert] = useState(false)
  const estAffichageMobile = useAffichageMobile()
  const enteteMasque = useMasquageEnteteDefilement(estAffichageMobile && !menuProfilOuvert)
  const classeEntete = `${estEcranFormulaire ? ' site-header-formulaire' : ''}${enteteMasque ? ' site-header-masque' : ''}`
  const avatar = (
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
  )

  const gererDeconnexion = async () => {
    await deconnecterUtilisateur()
    invaliderCacheCollections()
    definirUtilisateurConnecte(null)
    void navigate('/', { replace: true })
  }

  return (
    <Box component="header" className={`site-header${classeEntete}`}>
      <Container fluid className="header-inner">
        <Flex justify="space-between" align="center" gap="md" wrap="wrap">
          <Link
            className="brand"
            to={afficherActionsConnecte ? '/accueil-utilisateur' : '/'}
            aria-label={t('header.homeAriaLabel')}
          >
            <img className="brand-logo-complet" src={logoUrl} alt={t('header.logoAlt')} />
            <img className="brand-logo-compact" src="/imageSite/LogoBookydouIconNoText.svg?v=2" alt="" aria-hidden="true" />
          </Link>

          {contenuMobile ? (
            <div className="header-contexte-mobile">{contenuMobile}</div>
          ) : titreMobile ? <Text className="header-titre-mobile">{titreMobile}</Text> : null}

          <Group gap="sm" className="header-actions">
            {!afficherActionsConnecte ? <MenuInformationsMobile /> : null}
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
                  opened={menuProfilOuvert}
                  onChange={(ouvert) => {
                    definirMenuProfilOuvert(ouvert)
                    if (ouvert) {
                      prechargerProfilView()
                    }
                  }}
                  shadow="lg"
                  width={220}
                  position="bottom-end"
                  offset={8}
                  withinPortal
                >
                  <Menu.Target>
                    <UnstyledButton
                      className="header-avatar-bouton"
                      aria-label={t('header.account')}
                    >
                      {avatar}
                    </UnstyledButton>
                  </Menu.Target>

                  <Menu.Dropdown className="header-menu-dropdown menu-profil-dropdown">
                    <Group className="menu-profil-entete" justify="space-between" gap="sm">
                      <Text className="menu-profil-titre">{t('header.account')}</Text>
                      <ActionIcon
                        variant="subtle"
                        color="forest"
                        radius="xl"
                        aria-label={t('header.closeMenu')}
                        onClick={() => definirMenuProfilOuvert(false)}
                      >
                        <span aria-hidden="true">×</span>
                      </ActionIcon>
                    </Group>
                    <Menu.Label className="menu-profil-identifiant">{utilisateurConnecte?.login}</Menu.Label>
                    <div className="menu-profil-actions-principales">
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
                        component={Link}
                        to="/signaler"
                        state={{ pageOrigine: location.pathname }}
                        className="header-menu-item"
                        leftSection={<MessageSquarePlus size={17} aria-hidden="true" />}
                      >
                        {t('tickets.menu')}
                      </Menu.Item>
                    </div>
                    <Menu.Divider />
                    <div className="menu-profil-informations">
                      <LiensInformationsSite />
                    </div>
                    <Menu.Divider />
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
