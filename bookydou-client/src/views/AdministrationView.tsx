import { Alert, Paper, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core'
import { CircleAlert, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TableauDeBordAdministrationDto } from '../dto/administration/TableauDeBordAdministrationDto'
import PanneauTicketsAdministration from '../components/administration/PanneauTicketsAdministration'
import IndicateurChargement from '../components/public/IndicateurChargement'
import { ErreurAdministrationApi, recupererTableauDeBordAdministration } from '../services/administration'
import '../styles/espace-utilisateur.css'
import '../styles/page-publique.css'
import MainView from './MainView'

function AdministrationView() {
  const { t, i18n } = useTranslation()
  const [tableauDeBord, setTableauDeBord] = useState<TableauDeBordAdministrationDto | null>(null)
  const [chargement, setChargement] = useState(true)
  const [messageErreur, setMessageErreur] = useState<string | null>(null)
  const [accesRefuse, setAccesRefuse] = useState(false)

  useEffect(() => {
    async function chargerTableauDeBord() {
      try {
        setChargement(true)
        setMessageErreur(null)
        setAccesRefuse(false)
        setTableauDeBord(await recupererTableauDeBordAdministration())
      }
      catch (erreur) {
        if (erreur instanceof ErreurAdministrationApi && erreur.codeStatut === 403) {
          setAccesRefuse(true)
          return
        }

        setMessageErreur(erreur instanceof ErreurAdministrationApi ? erreur.message : t('administration.loadError'))
      }
      finally {
        setChargement(false)
      }
    }

    void chargerTableauDeBord()
  }, [t])

  const formatterDate = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <MainView tailleContenu="lg" classeContenu="page-publique-main">
      <Stack className="espace-utilisateur-shell-large administration-page" gap="lg">
        <Text className="profil-page-fil-ariane">{t('administration.eyebrow')}</Text>
        <Title order={1} className="espace-utilisateur-titre">{t('administration.title')}</Title>
        <Text className="profil-page-description">{t('administration.description')}</Text>

        {chargement ? <IndicateurChargement /> : null}
        {accesRefuse ? (
          <Alert color="yellow" icon={<ShieldCheck size={18} aria-hidden="true" />} radius="xl" variant="light">
            {t('administration.accessDenied')}
          </Alert>
        ) : null}
        {messageErreur ? (
          <Alert color="red" icon={<CircleAlert size={18} aria-hidden="true" />} radius="xl" variant="light">
            {messageErreur}
          </Alert>
        ) : null}

        {tableauDeBord ? (
          <>
            <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
              <CarteIndicateur libelle={t('administration.totalUsers')} valeur={tableauDeBord.nombreUtilisateurs} />
              <CarteIndicateur libelle={t('administration.totalBooks')} valeur={tableauDeBord.nombreLivres} />
            </SimpleGrid>

            <PanneauTicketsAdministration formatterDate={formatterDate} />
            <ListeUtilisateurs utilisateurs={tableauDeBord.derniersUtilisateurs} formatterDate={formatterDate} />
            <ListeLivres livres={tableauDeBord.derniersLivres} formatterDate={formatterDate} />
          </>
        ) : null}
      </Stack>
    </MainView>
  )
}

function CarteIndicateur({ libelle, valeur }: { libelle: string, valeur: number }) {
  return (
    <Paper className="espace-utilisateur-carte administration-indicateur" radius="xl" p="xl">
      <Text className="espace-utilisateur-meta">{libelle}</Text>
      <Text className="administration-indicateur-valeur">{valeur}</Text>
    </Paper>
  )
}

function ListeUtilisateurs({ utilisateurs, formatterDate }: {
  utilisateurs: TableauDeBordAdministrationDto['derniersUtilisateurs']
  formatterDate: Intl.DateTimeFormat
}) {
  const { t } = useTranslation()
  return (
    <Paper className="espace-utilisateur-carte administration-liste" radius="xl" p="xl">
      <Stack gap="md">
        <Title order={2} className="espace-utilisateur-titre administration-titre-section">{t('administration.recentUsers')}</Title>
        {utilisateurs.length === 0 ? <Text className="espace-utilisateur-meta">{t('administration.emptyUsers')}</Text> : (
          <Table.ScrollContainer minWidth={560}>
            <Table highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>{t('administration.login')}</Table.Th><Table.Th>{t('administration.email')}</Table.Th><Table.Th>{t('administration.registrationDate')}</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{utilisateurs.map(utilisateur => <Table.Tr key={`${utilisateur.email}-${utilisateur.dateInscription}`}><Table.Td>{utilisateur.login}</Table.Td><Table.Td>{utilisateur.email}</Table.Td><Table.Td>{formatterDate.format(new Date(utilisateur.dateInscription))}</Table.Td></Table.Tr>)}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Stack>
    </Paper>
  )
}

function ListeLivres({ livres, formatterDate }: {
  livres: TableauDeBordAdministrationDto['derniersLivres']
  formatterDate: Intl.DateTimeFormat
}) {
  const { t } = useTranslation()
  return (
    <Paper className="espace-utilisateur-carte administration-liste" radius="xl" p="xl">
      <Stack gap="md">
        <Title order={2} className="espace-utilisateur-titre administration-titre-section">{t('administration.recentBooks')}</Title>
        {livres.length === 0 ? <Text className="espace-utilisateur-meta">{t('administration.emptyBooks')}</Text> : (
          <Table.ScrollContainer minWidth={620}>
            <Table highlightOnHover>
              <Table.Thead><Table.Tr><Table.Th>{t('administration.titleColumn')}</Table.Th><Table.Th>{t('administration.author')}</Table.Th><Table.Th>{t('administration.isbn')}</Table.Th><Table.Th>{t('administration.addedDate')}</Table.Th></Table.Tr></Table.Thead>
              <Table.Tbody>{livres.map(livre => <Table.Tr key={`${livre.titre}-${livre.dateAjout}`}><Table.Td>{livre.titre}</Table.Td><Table.Td>{livre.auteur}</Table.Td><Table.Td>{livre.isbn}</Table.Td><Table.Td>{formatterDate.format(new Date(livre.dateAjout))}</Table.Td></Table.Tr>)}</Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}
      </Stack>
    </Paper>
  )
}

export default AdministrationView
