import { Drawer, UnstyledButton } from '@mantine/core'
import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

type ResumeLivreProps = {
  description: string
  tronquer: boolean
}

// Sur téléphone, le résumé est coupé pour que la fiche tienne sur un écran ;
// un appui l'affiche en entier dans un panneau.
function ResumeLivre({ description, tronquer }: ResumeLivreProps) {
  const { t } = useTranslation()
  const texteRef = useRef<HTMLSpanElement>(null)
  const [depasse, setDepasse] = useState(false)
  const [panneauOuvert, setPanneauOuvert] = useState(false)

  useLayoutEffect(() => {
    const texte = texteRef.current
    setDepasse(tronquer && texte !== null && texte.scrollHeight > texte.clientHeight + 1)
  }, [description, tronquer])

  const texte = (
    <span ref={texteRef} className={`fiche-livre-resume${tronquer ? ' fiche-livre-resume-tronque' : ''}`}>
      {description}
    </span>
  )

  return (
    <section className="fiche-livre-section">
      <h2 className="fiche-livre-sous-titre">{t('bookDetail.summary')}</h2>
      {depasse ? (
        <UnstyledButton className="fiche-livre-resume-bouton" onClick={() => setPanneauOuvert(true)}>
          {texte}
          <span className="fiche-livre-lien">{t('bookDetail.readMore')}</span>
        </UnstyledButton>
      ) : texte}

      <Drawer
        opened={panneauOuvert}
        onClose={() => setPanneauOuvert(false)}
        position="bottom"
        size="auto"
        title={t('bookDetail.summary')}
        classNames={{ content: 'panneau-bas-contenu', title: 'fiche-livre-sous-titre' }}
      >
        <span className="fiche-livre-resume">{description}</span>
      </Drawer>
    </section>
  )
}

export default ResumeLivre
