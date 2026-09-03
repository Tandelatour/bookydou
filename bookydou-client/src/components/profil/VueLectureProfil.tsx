import { Avatar, Button, Group, Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core'
import { PencilLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { UtilisateurDto } from '../../dto/utilisateurs/ProfilUtilisateurDto'

type VueLectureProfilProps = {
  messageSuccesProfil: string | null
  onModifier: () => void
  profil: UtilisateurDto
}

function VueLectureProfil({
  messageSuccesProfil,
  onModifier,
  profil,
}: VueLectureProfilProps) {
  const { t } = useTranslation()
  const imageProfilUrl = profil.imageProfilUrl?.trim() ?? ''

  return (
    <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
      <Stack gap="lg">
        <Group justify="space-between" align="flex-start" className="profil-entete">
          <Group gap="md" align="center" wrap="nowrap">
            <Avatar
              src={imageProfilUrl || undefined}
              alt={profil.login}
              radius="xl"
              size={88}
              className="profil-avatar"
              imageProps={{ crossOrigin: 'use-credentials' }}
            >
              {extraireInitiales(profil)}
            </Avatar>

            <div>
              <Title order={2} className="espace-utilisateur-titre">
                {t('profile.accountSection')}
              </Title>
              <Text className="espace-utilisateur-meta">{profil.login}</Text>
            </div>
          </Group>

          <Button
            radius="xl"
            color="forest"
            leftSection={<PencilLine size={18} aria-hidden="true" />}
            onClick={onModifier}
          >
            {t('profile.editAction')}
          </Button>
        </Group>

        {messageSuccesProfil ? (
          <Text className="espace-utilisateur-succes">{messageSuccesProfil}</Text>
        ) : null}

        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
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
      </Stack>
    </Paper>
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
