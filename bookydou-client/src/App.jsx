import {
  Badge,
  Box,
  Button,
  Card,
  Container,
  Flex,
  Grid,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  ThemeIcon,
  Title,
} from '@mantine/core'
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  LibraryBig,
  LogIn,
  Search,
  UserPlus,
} from 'lucide-react'
import './App.css'

const features = [
  {
    icon: Search,
    title: 'Retrouvez vos livres',
    kicker: 'Recherche rapide',
    description:
      'Ajoutez un ouvrage en quelques instants et retrouvez-le facilement quand vous en avez besoin.',
  },
  {
    icon: BookOpen,
    title: 'Suivez vos lectures',
    kicker: 'Au quotidien',
    description:
      'Gardez sous la main les livres lus, en cours ou a decouvrir plus tard.',
  },
  {
    icon: LibraryBig,
    title: 'Organisez vos envies',
    kicker: 'Collection claire',
    description:
      'Classez votre bibliotheque par themes, series, coups de coeur ou envies de lecture.',
  },
]

function App() {
  return (
    <Box className="app-shell">
      <Paper component="header" radius={0} className="site-header">
        <Container size="xl" className="header-inner">
          <Flex justify="space-between" align="center" gap="md" wrap="wrap">
            <a className="brand" href="/" aria-label="Bookydou accueil">
              <img src="/imageSite/LogoBookydouBanner.svg" alt="Logo Bookydou" />
            </a>

            <Group gap="sm" className="header-actions">
              <Button
                component="a"
                href="#inscription"
                variant="light"
                color="forest"
                leftSection={<UserPlus size={18} aria-hidden="true" />}
                radius="xl"
                size="md"
              >
                Inscription
              </Button>
              <Button
                component="a"
                href="#connexion"
                variant="filled"
                color="forest"
                leftSection={<LogIn size={18} aria-hidden="true" />}
                radius="xl"
                size="md"
              >
                Connexion
              </Button>
            </Group>
          </Flex>
        </Container>
      </Paper>

      <Container component="main" size="xl" className="page-content">
        <Paper className="hero-shell" radius={32} shadow="md">
          <Grid gutter={{ base: 28, md: 44 }} align="center">
            <Grid.Col span={{ base: 12, md: 6 }}>
              <Stack gap="lg" className="hero-copy">
                <Badge variant="light" color="forest" radius="xl" w="fit-content">
                  Votre bibliotheque personnelle
                </Badge>

                <ThemeIcon
                  size={64}
                  radius="xl"
                  variant="gradient"
                  gradient={{ from: 'parchment.4', to: 'forest.6', deg: 145 }}
                  className="hero-icon"
                >
                  <BookMarked size={34} strokeWidth={1.8} aria-hidden="true" />
                </ThemeIcon>

                <Title order={1} className="hero-title">
                  Tous vos livres, au meme endroit.
                </Title>

                <Text size="lg" className="hero-text">
                  Bookydou vous aide a ranger votre bibliotheque, suivre vos
                  lectures et retrouver vos envies en un clin d'oeil.
                </Text>

                <Group gap="sm">
                  <Button
                    component="a"
                    href="#inscription"
                    size="lg"
                    radius="xl"
                    color="forest"
                    rightSection={<ArrowRight size={18} aria-hidden="true" />}
                  >
                    Commencer
                  </Button>
                  <Button
                    component="a"
                    href="#fonctionnalites"
                    size="lg"
                    radius="xl"
                    variant="default"
                    color="forest"
                  >
                    Voir les fonctionnalites
                  </Button>
                </Group>
              </Stack>
            </Grid.Col>

            <Grid.Col span={{ base: 12, md: 6 }}>
              <Box className="hero-visual" aria-hidden="true">
                <Box className="hero-image" />
                <Card radius="xl" padding="lg" className="floating-card floating-card-top">
                  <Text className="floating-label">Simple</Text>
                  <Text fw={700} className="floating-text">
                    Ajoutez, classez et retrouvez vos livres facilement.
                  </Text>
                </Card>
                <Card
                  radius="xl"
                  padding="lg"
                  className="floating-card floating-card-bottom"
                >
                  <Text className="floating-label">Pratique</Text>
                  <Text fw={700} className="floating-text">
                    Une bibliotheque plus claire pour mieux choisir vos prochaines lectures.
                  </Text>
                </Card>
              </Box>
            </Grid.Col>
          </Grid>
        </Paper>

        <Stack gap="lg" className="features-section" id="fonctionnalites">
          <div>
            <Text className="section-kicker">Pourquoi Bookydou</Text>
            <Title order={2} className="section-title">
              Une facon simple de profiter pleinement de votre bibliotheque.
            </Title>
          </div>

          <SimpleGrid cols={{ base: 1, md: 3 }} spacing="lg">
            {features.map((feature) => {
              const Icon = feature.icon

              return (
                <Card key={feature.title} radius="xl" padding="xl" className="feature-card">
                  <ThemeIcon
                    size={54}
                    radius="lg"
                    variant="light"
                    color="forest"
                    className="feature-icon"
                  >
                    <Icon size={24} aria-hidden="true" />
                  </ThemeIcon>
                  <Text className="feature-kicker">{feature.kicker}</Text>
                  <Title order={3} className="feature-title">
                    {feature.title}
                  </Title>
                  <Text className="feature-text">{feature.description}</Text>
                </Card>
              )
            })}
          </SimpleGrid>
        </Stack>
      </Container>

      <Text component="footer" className="site-footer">
        2026 - Bookydou - Alpha
      </Text>
    </Box>
  )
}

export default App
