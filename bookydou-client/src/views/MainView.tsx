import { Box, Container } from '@mantine/core'
import type { ContainerProps } from '@mantine/core'
import type { ReactNode } from 'react'
import EnteteSite from '../components/public/EnteteSite'
import PiedPageSite from '../components/public/PiedPageSite'
import NavigationMobile from '../components/navigation/NavigationMobile'
import '../styles/main-view.css'

type MainViewProps = {
  banniere?: ReactNode
  children: ReactNode
  classeContenu?: string
  classeShell?: string
  tailleBanniere?: ContainerProps['size']
  tailleContenu?: ContainerProps['size']
}

function MainView({
  banniere,
  children,
  classeContenu,
  classeShell,
  tailleBanniere,
  tailleContenu = 'xl',
}: MainViewProps) {
  const classeAppShell = ['app-shell', classeShell].filter(Boolean).join(' ')
  const classeMain = ['main-view-contenu', classeContenu].filter(Boolean).join(' ')

  return (
    <Box className={classeAppShell}>
      <EnteteSite />

      {banniere ? (
        <Container size={tailleBanniere ?? tailleContenu} className="main-view-banniere">
          {banniere}
        </Container>
      ) : null}

      <Container component="main" size={tailleContenu} className={classeMain}>
        {children}
      </Container>

      <PiedPageSite />
      <NavigationMobile />
    </Box>
  )
}

export default MainView
