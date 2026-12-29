import { ActionIcon, Button, Drawer, Group, Menu, Stack } from '@mantine/core'
import { MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

type PanneauActionsLivreProps = {
  estAffichageMobile: boolean
  lienModification: string | null
  nomCollection: string | null
  peutAjouter: boolean
  peutRetirer: boolean
  onAjouter: () => void
  onRetirer: () => void
}

// Sur téléphone, les actions s'ouvrent dans un panneau depuis le bas de l'écran ;
// sur ordinateur, « Modifier » reste visible et le reste passe dans un menu.
function PanneauActionsLivre({
  estAffichageMobile,
  lienModification,
  nomCollection,
  peutAjouter,
  peutRetirer,
  onAjouter,
  onRetirer,
}: PanneauActionsLivreProps) {
  const { t } = useTranslation()
  const [panneauOuvert, setPanneauOuvert] = useState(false)
  const libelleRetrait = t('bookDetail.removeFrom', { nom: nomCollection ?? '' })

  if (!estAffichageMobile) {
    return (
      <Group gap="xs" wrap="nowrap">
        {lienModification ? (
          <Button component={Link} to={lienModification} variant="outline" color="forest" radius="xl" leftSection={<Pencil size={17} aria-hidden="true" />}>
            {t('bookDetail.edit')}
          </Button>
        ) : null}
        {peutAjouter || peutRetirer ? (
          <Menu shadow="lg" width={280} position="bottom-end" withinPortal>
            <Menu.Target>
              <ActionIcon variant="default" radius="xl" size={36} aria-label={t('bookDetail.moreActions')}>
                <MoreHorizontal size={19} aria-hidden="true" />
              </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
              {peutAjouter ? <Menu.Item leftSection={<Plus size={16} aria-hidden="true" />} onClick={onAjouter}>{t('bookDetail.addToOtherCollection')}</Menu.Item> : null}
              {peutRetirer ? <Menu.Item color="red" leftSection={<Trash2 size={16} aria-hidden="true" />} onClick={onRetirer}>{libelleRetrait}</Menu.Item> : null}
            </Menu.Dropdown>
          </Menu>
        ) : null}
      </Group>
    )
  }

  if (!lienModification && !peutAjouter && !peutRetirer) return null

  const fermerPuis = (action: () => void) => () => {
    setPanneauOuvert(false)
    action()
  }

  return (
    <>
      <ActionIcon variant="subtle" color="dark" radius="xl" size={44} aria-label={t('bookDetail.moreActions')} onClick={() => setPanneauOuvert(true)}>
        <MoreHorizontal size={22} aria-hidden="true" />
      </ActionIcon>
      <Drawer
        opened={panneauOuvert}
        onClose={() => setPanneauOuvert(false)}
        position="bottom"
        size="auto"
        title={t('bookDetail.actions')}
        classNames={{ content: 'panneau-bas-contenu', title: 'panneau-bas-titre' }}
      >
        <Stack gap={4}>
          {lienModification ? (
            <Button component={Link} to={lienModification} variant="subtle" color="dark" size="lg" justify="flex-start" className="panneau-bas-action" leftSection={<Pencil size={20} aria-hidden="true" />}>
              {t('bookDetail.editBook')}
            </Button>
          ) : null}
          {peutAjouter ? (
            <Button variant="subtle" color="dark" size="lg" justify="flex-start" className="panneau-bas-action" leftSection={<Plus size={20} aria-hidden="true" />} onClick={fermerPuis(onAjouter)}>
              {t('bookDetail.addToOtherCollection')}
            </Button>
          ) : null}
          {peutRetirer ? (
            <Button variant="subtle" color="red" size="lg" justify="flex-start" className="panneau-bas-action" leftSection={<Trash2 size={20} aria-hidden="true" />} onClick={fermerPuis(onRetirer)}>
              {libelleRetrait}
            </Button>
          ) : null}
          <Button variant="default" radius="xl" size="lg" mt="xs" onClick={() => setPanneauOuvert(false)}>
            {t('bookDetail.cancel')}
          </Button>
        </Stack>
      </Drawer>
    </>
  )
}

export default PanneauActionsLivre
