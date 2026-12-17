import { useEffect, useRef, type ReactNode } from 'react'
import { X, Trash2 } from 'lucide-react'

export function Dialog({
  title,
  close,
  children,
  locked = false,
  allowUpdate = false,
}: {
  title: string
  close: () => void
  children: ReactNode
  locked?: boolean
  allowUpdate?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  return (
    <dialog
      ref={ref}
      data-allow-update={allowUpdate || undefined}
      aria-label={title}
      onCancel={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault()
        if (!locked) close()
      }}
      onClick={(e) => {
        if (!locked && e.target === e.currentTarget) close()
      }}
    >
      <section className="modal">
        <header className="row">
          <h2>{title}</h2>
          <button autoFocus className="plain" aria-label="关闭" disabled={locked} onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  )
}
export function Confirm({
  title,
  detail,
  accept,
  cancel,
  label = '确认删除',
}: {
  title: string
  detail: string
  accept: () => void
  cancel: () => void
  label?: string
}) {
  return (
    <Dialog title={title} close={cancel}>
      <div className="stack">
        <p>{detail}</p>
        <div className="pair">
          <button className="btn" onClick={cancel}>
            取消
          </button>
          <button className="btn danger" onClick={accept}>
            {label}
          </button>
        </div>
      </div>
    </Dialog>
  )
}
export const DeleteButton = ({ onClick }: { onClick: () => void }) => (
  <button type="button" className="plain delete" onClick={onClick}>
    <Trash2 size={17} />
    删除
  </button>
)
