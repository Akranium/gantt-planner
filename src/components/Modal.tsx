import { useEffect, useRef, type MouseEvent, type ReactNode } from "react"

type ModalProps = {
  open: boolean
  onClose: () => void
  children: ReactNode
}

// A pop-up built on the browser's <dialog> element, which already handles
// dimming the page, closing on Escape and keeping keyboard focus inside.
function Modal({ open, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  // <dialog> is opened and closed with methods, not attributes, so React
  // state is synced to it after each render
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Clicks on the dialog element itself (not its contents) are on the
  // dimmed backdrop around the box
  function handleClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      onClose={onClose} // fires on Escape too
      onClick={handleClick}
    >
      {/* Only render the contents while open, so each opening starts fresh */}
      {open && <div className="modal-content">{children}</div>}
    </dialog>
  )
}

export default Modal
