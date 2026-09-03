import { Box, Container } from '@mantine/core'
import type { ContainerProps } from '@mantine/core'
import type { ReactNode } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'
import EnteteSite from '../components/public/EnteteSite'
import PiedPageSite from '../components/public/PiedPageSite'
import NavigationMobile from '../components/navigation/NavigationMobile'
import type { ContexteTransitionVueMobile } from '../components/navigation/TransitionVuesMobile'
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
  const location = useLocation()
  const contexteTransition = useOutletContext<ContexteTransitionVueMobile>()
  const classeAppShell = ['app-shell', classeShell, contexteTransition?.classeTransitionVue].filter(Boolean).join(' ')
  const classeMain = ['main-view-contenu', classeContenu].filter(Boolean).join(' ')

  return (
    <>
      <Box key={contexteTransition?.cleVue ?? location.key} className={classeAppShell}>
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
      <NavigationMobile />
    </>
  )
}

export default MainView
