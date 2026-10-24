import { Menu } from '@mantine/core'
import type { ReactNode } from 'react'

type MenuContextuelLivreProps = {
  x: number
  y: number
  actions: ReactNode
  onFermer: () => void
}

// Menu ouvert au clic droit sur une ligne, positionné à l'endroit du clic.
function MenuContextuelLivre({ x, y, actions, onFermer }: MenuContextuelLivreProps) {
  return (
    <Menu
      closeOnClickOutside
      opened
      onChange={(ouvert) => {
        if (!ouvert) {
          onFermer()
        }
      }}
      position="bottom-start"
      shadow="md"
      withinPortal
    >
      <Menu.Target>
        <div
          aria-hidden="true"
          className="collection-tableau-menu-cible"
          style={{ left: x, top: y }}
        />
      </Menu.Target>
      <Menu.Dropdown onMouseLeave={onFermer}>
        {actions}
      </Menu.Dropdown>
    </Menu>
  )
}

export default MenuContextuelLivre
