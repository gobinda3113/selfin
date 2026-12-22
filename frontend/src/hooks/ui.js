import { useEffect, useRef } from 'react'

export function usePageTitle(title) {
  useEffect(() => {
    const base = 'Self Fin'
    document.title = title ? `${title} · ${base}` : base
  }, [title])
}

export function useFocusTrap(active, ref, onClose) {
  const onCloseRef = useRef(onClose)
  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  useEffect(() => {
    if (!active || !ref.current) return undefined
    const node = ref.current
    const previouslyFocused = document.activeElement
    const selector =
      'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'

    const focusables = () => Array.from(node.querySelectorAll(selector))
    const first = focusables()[0]
    // Don't steal focus if user is already typing inside the dialog
    if (first && !node.contains(document.activeElement)) first.focus()

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current?.()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusables()
      if (items.length === 0) return
      const firstEl = items[0]
      const lastEl = items[items.length - 1]
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault()
        lastEl.focus()
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault()
        firstEl.focus()
      }
    }

    node.addEventListener('keydown', onKeyDown)
    return () => {
      node.removeEventListener('keydown', onKeyDown)
      if (previouslyFocused && previouslyFocused.focus) previouslyFocused.focus()
    }
  }, [active])
}
