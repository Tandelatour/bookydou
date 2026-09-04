import { useEffect, useRef, useState } from 'react'

export function useVisibiliteProche<TElement extends Element>(marge: string = '400px') {
  const referenceElement = useRef<TElement | null>(null)
  const [estVisible, setEstVisible] = useState(false)

  useEffect(() => {
    const element = referenceElement.current

    if (!element || !('IntersectionObserver' in window)) {
      setEstVisible(true)
      return
    }

    const observateur = new IntersectionObserver(([entree]) => {
      if (!entree.isIntersecting) {
        return
      }

      setEstVisible(true)
      observateur.disconnect()
    }, { rootMargin: marge })

    observateur.observe(element)

    return () => {
      observateur.disconnect()
    }
  }, [marge])

  return { estVisible, referenceElement }
}
