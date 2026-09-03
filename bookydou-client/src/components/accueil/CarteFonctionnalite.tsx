import { Card, Text, ThemeIcon, Title } from '@mantine/core'
import type { LucideIcon } from 'lucide-react'

type CarteFonctionnaliteProps = {
  description: string
  icone: LucideIcon
  titre: string
}

function CarteFonctionnalite({
  description,
  icone: Icone,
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
      <Title order={3} className="feature-title">
        {titre}
      </Title>
      <Text className="feature-text">{description}</Text>
    </Card>
  )
}

export default CarteFonctionnalite
