import { Card, Text, ThemeIcon, Title } from '@mantine/core'
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties } from 'react'

type CarteFonctionnaliteProps = {
  description: string
  icone: LucideIcon
  ordreAnimation: number
  titre: string
}

function CarteFonctionnalite({
  description,
  icone: Icone,
  ordreAnimation,
  titre,
}: CarteFonctionnaliteProps) {
  return (
    <Card
      radius="xl"
      padding="xl"
      className="feature-card animation-revelation"
      style={{ '--delai-revelation': `${ordreAnimation * 90}ms` } as CSSProperties}
    >
      <ThemeIcon
        size={54}
        radius="lg"
        variant="light"
        color="forest"
        className="feature-icon"
      >
        <Icone size={24} aria-hidden="true" />
      </ThemeIcon>
      <Title order={3} className="feature-title">
        {titre}
      </Title>
      <Text className="feature-text">{description}</Text>
    </Card>
  )
}

export default CarteFonctionnalite
