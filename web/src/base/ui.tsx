import {
  useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

const FIELD = 'w-full min-w-0 rounded border border-line bg-panel px-3 py-2 text-base text-text placeholder:text-muted disabled:opacity-60 sm:text-sm'
const LABEL = 'grid min-w-0 gap-1 text-sm text-muted'

export function Card({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded border border-line bg-panel p-4 sm:p-5">
      {title && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

const VARIANTS = {
  primary: 'bg-brand font-semibold text-on-brand hover:brightness-110',
  quiet: 'border border-line bg-panel hover:bg-raised',
  danger: 'border border-danger text-danger hover:bg-raised',
  plain: 'text-muted hover:bg-raised hover:text-text',
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANTS
}) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

export function Input({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className={LABEL}>{label}<input className={FIELD} {...props} /></label>
}

export function TextArea({ label, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return <label className={LABEL}>{label}<textarea className={`${FIELD} resize-y`} {...props} /></label>
}

export function Select({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className={LABEL}>{label}<select className={FIELD} {...props}>{children}</select></label>
}

export function Notice({ tone = 'error', children }: { tone?: 'error' | 'success'; children?: ReactNode }) {
  if (!children) return null
  const error = tone === 'error'
  return (
    <p role={error ? 'alert' : 'status'} className={`rounded border-l-4 bg-panel px-3 py-2 text-sm ${error ? 'border-danger text-danger' : 'border-good text-good'}`}>
      {children}
    </p>
  )
}

export function Meter({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <progress
      aria-label={label}
      className="h-2 w-full overflow-hidden rounded-full [&::-moz-progress-bar]:bg-brand [&::-webkit-progress-bar]:bg-raised [&::-webkit-progress-value]:bg-brand"
      max={Math.max(max, 1)}
      value={Math.min(value, max)}
    />
  )
}

/** Label kecil, misalnya status naskah. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="inline-block rounded-full border border-line bg-raised px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-brand">{children}</span>
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted">{children}</p>
}

/** Jendela di atas halaman. Fokus dan tombol Esc diurus peramban lewat elemen dialog. */
export function Modal({ title, onClose, className = '', children }: {
  title: string
  onClose: () => void
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => ref.current?.showModal(), [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current.close()}
      className={`max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded border border-line bg-panel p-0 text-text ${className || 'm-auto'}`}
    >
      {children}
    </dialog>
  )
}

/** Minta kepastian sebelum tindakan yang tidak bisa dibatalkan. */
export function Confirm({ title, action, busy, onConfirm, onClose, children }: {
  title: string
  action: string
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="grid gap-4 p-5">
        <h2 className="font-serif text-lg font-semibold">{title}</h2>
        <div className="text-sm text-muted">{children}</div>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>Batal</Button>
          <Button variant="danger" disabled={busy} onClick={onConfirm}>{action}</Button>
        </div>
      </div>
    </Modal>
  )
}
