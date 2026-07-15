import { Container, Flex, Text } from '@mantine/core'
import { useTranslation } from 'react-i18next'
import SelecteurLangue from '../entete/SelecteurLangue'

function PiedPageSite() {
  const { i18n, t } = useTranslation()
  const langueActive = i18n.resolvedLanguage === 'en' ? 'en' : 'fr'

  return (
    <footer className="site-footer">
      <Container size="xl">
        <Flex
          justify="space-between"
          align="center"
          gap="md"
          wrap="wrap"
          className="site-footer-inner"
        >
          <Text className="site-footer-note">{t('footer.alpha')}</Text>
          <SelecteurLangue
            compacte
            langueActive={langueActive}
            libelle={t('header.languageLabel')}
            onChangerLangue={(langue) => {
              void i18n.changeLanguage(langue)
            }}
          />
        </Flex>
      </Container>
    </footer>
  )
}

export default PiedPageSite
