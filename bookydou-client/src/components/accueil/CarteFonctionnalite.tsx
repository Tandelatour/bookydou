import { Card, Text, ThemeIcon, Title } from '@mantine/core'
import type { LucideIcon } from 'lucide-react'

type CarteFonctionnaliteProps = {
  description: string
  icone: LucideIcon
  kicker: string
  titre: string
}

function CarteFonctionnalite({
  description,
  icone: Icone,
  kicker,
  titre,
}: CarteFonctionnaliteProps) {
  return (
    <Card radius="xl" padding="xl" className="feature-card">
      <ThemeIcon
        size={54}
        radius="lg"
        variant="light"
        color="forest"
        className="feature-icon"
      >
        <Icone size={24} aria-hidden="true" />
      </ThemeIcon>
      <Text className="feature-kicker">{kicker}</Text>
      <Title order={3} className="feature-title">
        {titre}
      </Title>
      <Text className="feature-text">{description}</Text>
    </Card>
  )
}

export default CarteFonctionnalite
