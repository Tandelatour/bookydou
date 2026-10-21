import { Avatar, Button, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { PencilLine, ShieldCheck, UserRound } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import type { UtilisateurDto } from '../../dto/utilisateurs/ProfilUtilisateurDto'

type VueLectureProfilProps = {
  messageSuccesProfil: string | null
  onModifier: () => void
  profil: UtilisateurDto
  estAdministrateur: boolean
}

function VueLectureProfil({
  messageSuccesProfil,
  onModifier,
  profil,
  estAdministrateur,
}: VueLectureProfilProps) {
  const { t } = useTranslation()
  const imageProfilUrl = profil.imageProfilUrl?.trim() ?? ''

  return (
    <div className="profil-page-grille">
      <Paper className="profil-panneau-identite" radius="xl" p="xl">
        <Stack align="center" gap="sm">
          <Avatar
            src={imageProfilUrl || undefined}
            alt={profil.login}
            radius="xl"
            size={112}
            className="profil-avatar"
            imageProps={{ crossOrigin: 'use-credentials' }}
          >
            {extraireInitiales(profil)}
          </Avatar>
          <Title order={2} className="profil-identite-login">{profil.login}</Title>
          <Text className="espace-utilisateur-meta">{profil.email}</Text>
          <div className="profil-identite-separateur" />
          <Text className="profil-identite-libelle">{t('profile.accountSection')}</Text>
        </Stack>
      </Paper>

      <Stack className="profil-page-contenu" gap="lg">
        <Paper className="espace-utilisateur-carte profil-carte-compte" radius="xl" p="xl">
          <Stack gap="lg">
            <Group justify="space-between" align="center" className="profil-entete">
              <Group gap="sm" wrap="nowrap">
                <span className="profil-icone-section" aria-hidden="true"><UserRound size={20} /></span>
                <div>
                  <Title order={2} className="espace-utilisateur-titre">{t('profile.accountSection')}</Title>
                  <Text className="espace-utilisateur-meta">{t('profile.description')}</Text>
                </div>
              </Group>
              <Button
                radius="xl"
                variant="light"
                color="forest"
                leftSection={<PencilLine size={18} aria-hidden="true" />}
                onClick={onModifier}
              >
                {t('profile.editAction')}
              </Button>
            </Group>

            {messageSuccesProfil ? <Text className="espace-utilisateur-succes">{messageSuccesProfil}</Text> : null}

            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <BlocInformationProfil etiquette={t('profile.fields.email')} valeur={profil.email} />
              <BlocInformationProfil etiquette={t('profile.fields.login')} valeur={profil.login} />
              <BlocInformationProfil etiquette={t('profile.fields.prenom')} valeur={profil.prenom} />
              <BlocInformationProfil etiquette={t('profile.fields.nom')} valeur={profil.nom} />
              <BlocInformationProfil
                etiquette={t('profile.fields.imageProfil')}
                valeur={imageProfilUrl || null}
                texteLien={t('profile.imageAdded')}
                occupeTouteLaLargeur
                estLien
              />
            </SimpleGrid>

            {estAdministrateur ? (
              <Button
                component={Link}
                to="/administration"
                radius="xl"
                variant="light"
                color="forest"
                leftSection={<ShieldCheck size={18} aria-hidden="true" />}
              >
                {t('profile.administrationAction')}
              </Button>
            ) : null}
          </Stack>
        </Paper>

        <Paper className="profil-encart-description" radius="xl" p="xl">
          <Text className="profil-encart-surtitre">{t('profile.eyebrow')}</Text>
          <Text className="profil-encart-texte">{t('profile.description')}</Text>
        </Paper>
      </Stack>
    </div>
  )
}

type BlocInformationProfilProps = {
  etiquette: string
  estLien?: boolean
  occupeTouteLaLargeur?: boolean
  texteLien?: string
  valeur: string | null
}

function BlocInformationProfil({
  etiquette,
  estLien = false,
  occupeTouteLaLargeur = false,
  texteLien,
  valeur,
}: BlocInformationProfilProps) {
  const { t } = useTranslation()
  const valeurNettoyee = valeur?.trim()

  return (
    <div className={occupeTouteLaLargeur ? 'profil-information profil-information-large' : 'profil-information'}>
      <Text className="ajout-livre-sous-titre">{etiquette}</Text>
      {valeurNettoyee ? (
        estLien ? (
          <Text
            component="a"
            href={valeurNettoyee}
            target="_blank"
            rel="noreferrer"
            className="profil-lien-image espace-utilisateur-texte"
          >
            {texteLien ?? valeurNettoyee}
          </Text>
        ) : (
          <Text className="espace-utilisateur-texte">{valeurNettoyee}</Text>
        )
      ) : (
        <Text className="espace-utilisateur-meta">{t('bookDetail.notProvided')}</Text>
      )}
    </div>
  )
}

function extraireInitiales(profil: UtilisateurDto) {
  const source = [profil.prenom, profil.nom]
    .filter((valeur) => typeof valeur === 'string' && valeur.trim().length > 0)
    .join(' ')
    .trim()

  if (!source) {
    return profil.login.slice(0, 2).toUpperCase()
  }

  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((fragment) => fragment[0]?.toUpperCase() ?? '')
    .join('')
}

export default VueLectureProfil
