import { useEffect, useRef } from 'react'

let openModals = 0
let previousOverflow = ''

// Shared lock also supports a fragrance dialog opened above the catalog.
export function useModal() {
  const ref = useRef<HTMLDialogElement>(null)
  const trigger = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null)
  useEffect(() => {
    const dialog = ref.current
    const returnFocus = trigger.current
    dialog?.showModal()
    if (openModals === 0) previousOverflow = document.body.style.overflow
    openModals += 1
    document.body.style.overflow = 'hidden'
    return () => {
      dialog?.close()
      openModals -= 1
      if (openModals === 0) document.body.style.overflow = previousOverflow
      queueMicrotask(() => {
        if (!dialog?.open && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
      })
    }
  }, [])
  return ref
}
