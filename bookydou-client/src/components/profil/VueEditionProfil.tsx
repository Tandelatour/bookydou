import { Avatar, Button, FileInput, Group, Paper, Stack, Text, TextInput, Title } from '@mantine/core'
import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSourceImage } from '../../hooks/useSourceImage'
import type { ModifierUtilisateurDto } from '../../dto/utilisateurs/ProfilUtilisateurDto'

type VueEditionProfilProps = {
  estEnCoursProfil: boolean
  estEnCoursSuppression: boolean
  fichierImageProfil: File | null
  imageProfilUrlAffichee: string | null
  messageSuccesProfil: string | null
  onAnnuler: () => void
  onChangerChampProfil: (
    champ: keyof ModifierUtilisateurDto,
    valeur: string,
  ) => void
  onChangerImageProfil: (fichier: File | null) => void
  onSoumettreProfil: (event: React.FormEvent<HTMLFormElement>) => Promise<void>
  onSupprimerCompte: () => Promise<void>
  valeursProfil: ModifierUtilisateurDto
}

function VueEditionProfil({
  estEnCoursProfil,
  estEnCoursSuppression,
  fichierImageProfil,
  imageProfilUrlAffichee,
  messageSuccesProfil,
  onAnnuler,
  onChangerChampProfil,
  onChangerImageProfil,
  onSoumettreProfil,
  onSupprimerCompte,
  valeursProfil,
}: VueEditionProfilProps) {
  const { t } = useTranslation()
  const sourceImageProfil = useSourceImage(imageProfilUrlAffichee)

  return (
    <Stack gap="lg">
      <Paper className="espace-utilisateur-carte" radius="xl" p="xl">
        <form onSubmit={(event) => void onSoumettreProfil(event)}>
          <Stack gap="md">
            <Group justify="space-between" align="flex-start" className="profil-entete">
              <Group gap="md" align="center" wrap="nowrap">
                <Avatar
                  src={sourceImageProfil}
                  alt={valeursProfil.login || t('profile.accountSection')}
                  radius="xl"
                  size={88}
                  className="profil-avatar"
                >
                  {extraireInitiales(valeursProfil)}
                </Avatar>

                <div>
                  <Title order={2} className="espace-utilisateur-titre">
                    {t('profile.accountSection')}
                  </Title>
                  <Text className="espace-utilisateur-meta">{t('profile.editDescription')}</Text>
                </div>
              </Group>

              <Button radius="xl" variant="light" color="forest" onClick={onAnnuler}>
                {t('profile.cancel')}
              </Button>
            </Group>

            <FileInput
              label={t('profile.fields.imageProfil')}
              description={t('profile.imageHelp')}
              accept="image/png,image/jpeg,image/webp"
              clearable
              radius="xl"
              value={fichierImageProfil}
              onChange={onChangerImageProfil}
            />
            <TextInput
              label={t('profile.fields.email')}
              value={valeursProfil.email}
              readOnly
              radius="xl"
            />
            <TextInput
              label={t('profile.fields.login')}
              value={valeursProfil.login}
              onChange={(event) => {
                onChangerChampProfil('login', event.currentTarget.value)
              }}
              radius="xl"
            />
            <TextInput
              label={t('profile.fields.prenom')}
              value={valeursProfil.prenom}
              onChange={(event) => {
                onChangerChampProfil('prenom', event.currentTarget.value)
              }}
              radius="xl"
            />
            <TextInput
              label={t('profile.fields.nom')}
              value={valeursProfil.nom}
              onChange={(event) => {
                onChangerChampProfil('nom', event.currentTarget.value)
              }}
              radius="xl"
            />
            {messageSuccesProfil ? <Text className="espace-utilisateur-succes">{messageSuccesProfil}</Text> : null}
            <Group justify="flex-start">
              <Button type="submit" radius="xl" color="forest" loading={estEnCoursProfil}>
                {t('profile.save')}
              </Button>
            </Group>
          </Stack>
        </form>
      </Paper>

      <Paper className="espace-utilisateur-carte espace-utilisateur-carte-danger" radius="xl" p="xl">
        <Stack gap="md">
          <Title order={2} className="espace-utilisateur-titre">
            {t('profile.deleteSection')}
          </Title>
          <Text className="espace-utilisateur-texte">{t('profile.deleteDescription')}</Text>
          <Group justify="flex-start">
            <Button
              color="red"
              radius="xl"
              loading={estEnCoursSuppression}
              leftSection={<Trash2 size={18} aria-hidden="true" />}
              onClick={() => void onSupprimerCompte()}
            >
              {t('profile.deleteAction')}
            </Button>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  )
}

function extraireInitiales(valeursProfil: ModifierUtilisateurDto) {
  const source = [valeursProfil.prenom, valeursProfil.nom]
    .filter((valeur) => valeur.trim().length > 0)
    .join(' ')
    .trim()

  if (!source) {
    return valeursProfil.login.slice(0, 2).toUpperCase()
  }

  return source
    .split(/\s+/)
    .slice(0, 2)
    .map((fragment) => fragment[0]?.toUpperCase() ?? '')
    .join('')
}

export default VueEditionProfil
