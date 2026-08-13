import { Anchor, Stack, Text, Title } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

type LienInformationPublique = {
  etiquette: string
  href?: string
  to?: string
}

type SectionInformationPublique = {
  liens?: LienInformationPublique[]
  paragraphes?: string[]
  titre: string
}

type PageInformationPubliqueProps = {
  cleTraduction: string
}

function PageInformationPublique({ cleTraduction }: PageInformationPubliqueProps) {
  const { t } = useTranslation()
  const sections = t(`${cleTraduction}.sections`, {
    returnObjects: true,
  }) as SectionInformationPublique[]

  return (
    <Stack gap="xl" className="page-information-contenu">
      {sections.map((section) => (
        <section key={section.titre} className="page-information-section">
          <Title order={2} className="page-information-titre-section">
            {section.titre}
          </Title>

          {section.paragraphes?.map((paragraphe) => (
            <Text key={paragraphe} className="page-information-texte">
              {paragraphe}
            </Text>
          ))}

          {section.liens ? (
            <Stack gap="xs" className="page-information-liens">
              {section.liens.map((lien) => (
                <LienInformation key={`${lien.etiquette}-${lien.href ?? lien.to}`} lien={lien} />
              ))}
            </Stack>
          ) : null}
        </section>
      ))}
    </Stack>
  )
}

function LienInformation({ lien }: { lien: LienInformationPublique }) {
  if (lien.to) {
    return (
      <Anchor component={Link} to={lien.to} className="page-information-lien">
        {lien.etiquette}
      </Anchor>
    )
  }

  return (
    <Anchor
      href={lien.href}
      target="_blank"
      rel="noreferrer"
      className="page-information-lien"
    >
      {lien.etiquette}
    </Anchor>
  )
}

export default PageInformationPublique
