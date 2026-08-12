import { Box, Container } from '@mantine/core'
import type { ContainerProps } from '@mantine/core'
import type { ReactNode } from 'react'
import EnteteSite from '../components/public/EnteteSite'
import PiedPageSite from '../components/public/PiedPageSite'
import '../styles/main-view.css'

type MainViewProps = {
  banniere?: ReactNode
  children: ReactNode
  classeContenu?: string
  tailleBanniere?: ContainerProps['size']
  tailleContenu?: ContainerProps['size']
}

function MainView({
  banniere,
  children,
  classeContenu,
  tailleBanniere,
  tailleContenu = 'xl',
}: MainViewProps) {
  const classeMain = ['main-view-contenu', classeContenu].filter(Boolean).join(' ')

  return (
    <Box className="app-shell">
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
    </Box>
  )
}

export default MainView
