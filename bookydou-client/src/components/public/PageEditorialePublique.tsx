import { Button, Group, Stack, Text, Title } from '@mantine/core'
import { ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'

type LienEditorialPublic = {
  etiquette: string
  href: string
}

type PageEditorialePubliqueProps = {
  cleTraduction: string
  imagePosition?: 'gauche' | 'droite'
  varianteVisuelle: 'bookydou' | 'createur'
}

function PageEditorialePublique({
  cleTraduction,
  imagePosition = 'droite',
  varianteVisuelle,
}: PageEditorialePubliqueProps) {
  const { t } = useTranslation()
  const paragraphes = t(`${cleTraduction}.paragraphes`, {
    returnObjects: true,
  }) as string[]
  const lien = t(`${cleTraduction}.lien`, {
    returnObjects: true,
  }) as LienEditorialPublic | string
  const liensTraduits = t(`${cleTraduction}.liens`, {
    returnObjects: true,
  }) as LienEditorialPublic[] | string
  const liens = Array.isArray(liensTraduits)
    ? liensTraduits
    : typeof lien === 'object' && lien !== null && 'href' in lien
      ? [lien]
      : []

  return (
    <div className={`page-editoriale-grille page-editoriale-grille-${imagePosition}`}>
      <div
        className={`page-editoriale-visuel page-editoriale-visuel-${varianteVisuelle}`}
        aria-hidden="true"
      />

      <Stack gap="lg" className="page-editoriale-contenu">
        <Title order={2} className="page-editoriale-titre">
          {t(`${cleTraduction}.titreEditorial`)}
        </Title>

        <Stack gap="md">
          {paragraphes.map((paragraphe) => (
            <Text key={paragraphe} className="page-editoriale-texte">
              {paragraphe}
            </Text>
          ))}
        </Stack>

        {liens.length > 0 ? (
          <Group gap="sm" className="page-editoriale-actions">
            {liens.map((lienEditorial) => (
              <Button
                key={lienEditorial.href}
                component="a"
                href={lienEditorial.href}
                target="_blank"
                rel="noreferrer"
                radius="xl"
                color="forest"
                variant="light"
                className="page-editoriale-action"
                rightSection={<ExternalLink size={16} aria-hidden="true" />}
              >
                {lienEditorial.etiquette}
              </Button>
            ))}
          </Group>
        ) : null}
      </Stack>
    </div>
  )
}

export default PageEditorialePublique
