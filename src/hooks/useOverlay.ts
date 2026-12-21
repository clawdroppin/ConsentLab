import { useEffect, useRef, type RefObject } from 'react'

/*
 * Shared overlay behaviour for modal surfaces (Sidebar drawer on narrow
 * viewports, Coach panel, Sandbox preferences modal):
 *
 *  - focus moves into the overlay on open (first focusable element, or the
 *    element marked `data-autofocus` when present),
 *  - Tab / Shift+Tab are trapped inside the overlay,
 *  - Escape closes the overlay via `onClose`,
 *  - background scrolling is locked while the overlay is open,
 *  - focus returns to whatever was focused before the overlay opened.
 *
 * `active` should only be true while the overlay is presented as a modal.
 * Callers that are sometimes a static, in-flow region (the Sidebar at
 * lg+) pass `false` then, so the hook stays out of the way.
 */

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function focusableElements(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.getClientRects().length > 0,
  )
}

// Body scroll lock shared by concurrent overlays: only the first lock
// saves/restores the previous overflow value.
let lockCount = 0
let savedOverflow = ''

function lockScroll() {
  if (lockCount === 0) {
    savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  lockCount += 1
}

function unlockScroll() {
  lockCount = Math.max(0, lockCount - 1)
  if (lockCount === 0) document.body.style.overflow = savedOverflow
}

export function useOverlay<T extends HTMLElement>(
  active: boolean,
  onClose: () => void,
): RefObject<T> {
  const dialogRef = useRef<T>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!active) return
    const dialog = dialogRef.current
    if (!dialog) return

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    lockScroll()

    const initial =
      dialog.querySelector<HTMLElement>('[data-autofocus]') ??
      focusableElements(dialog)[0] ??
      dialog
    // Fall back to the dialog itself when it has no focusable children;
    // callers should give it tabIndex={-1} in that case.
    initial.focus({ preventScroll: true })

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = focusableElements(dialog)
      if (items.length === 0) {
        e.preventDefault()
        dialog.focus({ preventScroll: true })
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const activeEl = document.activeElement
      if (e.shiftKey) {
        if (activeEl === first || !(activeEl instanceof Node) || !dialog.contains(activeEl)) {
          e.preventDefault()
          last.focus({ preventScroll: true })
        }
      } else if (activeEl === last || !(activeEl instanceof Node) || !dialog.contains(activeEl)) {
        e.preventDefault()
        first.focus({ preventScroll: true })
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      unlockScroll()
      if (previousFocus && document.contains(previousFocus)) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [active])

  return dialogRef
}
