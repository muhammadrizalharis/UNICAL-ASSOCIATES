import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Role, User } from '../../../shared/base.ts'
import { SITE } from './api.ts'
import { Icon } from './icons.tsx'
import { Button, Modal } from './ui.tsx'

export interface Page {
  path: string
  label: string
  /** Kosong berarti untuk umum. `user` berarti semua yang sudah masuk. */
  access?: Role
}

interface Props {
  brand: ReactNode
  pages: Page[]
  user: User | null
  path: string
  footer: ReactNode
  onLogout: () => void
  children: ReactNode
}

const LINK = 'border-b-2 border-transparent px-1 py-2 text-sm text-muted hover:text-brand aria-[current]:border-brand aria-[current]:font-semibold aria-[current]:text-brand'

/** Kerangka halaman: kop di atas dengan baris menu, dan laci menu di layar sempit. */
export function Shell({ brand, pages, user, path, footer, onLogout, children }: Props) {
  const [open, setOpen] = useState(false)
  const main = useRef<HTMLElement>(null)
  const focused = useRef(path)
  useEffect(() => setOpen(false), [path])
  // Fokus dipindah supaya pembaca layar mulai dari isi halaman yang baru. Selama laci menu terbuka, isinya tidak bisa
  // menerima fokus, jadi ditunggu sampai tertutup.
  useEffect(() => {
    if (open || focused.current === path) return
    focused.current = path
    main.current?.focus({ preventScroll: true })
  }, [path, open])

  const shown = pages.filter(({ access }) => !access || (user && (access === 'user' || access === user.role)))
  const links = (
    <nav aria-label="Menu utama" className="flex flex-col gap-x-5 lg:flex-row lg:flex-wrap">
      {shown.map((page) => (
        <a key={page.path} href={page.path} aria-current={path.startsWith(page.path) ? 'page' : undefined} className={LINK}>{page.label}</a>
      ))}
    </nav>
  )
  const account = user ? (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <span className="min-w-0 truncate text-muted" title={user.username}>{user.name}</span>
      <Button variant="quiet" onClick={onLogout}>Keluar</Button>
    </div>
  ) : (
    <a href="/masuk" className="inline-flex min-h-9 items-center rounded border border-brand px-3 text-sm font-semibold hover:bg-raised">Masuk</a>
  )

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#isi" className="sr-only focus:not-sr-only focus:p-2">Langsung ke isi</a>
      <header className="border-t-4 border-b border-t-brand border-b-line bg-panel">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <a href="/" className="flex min-w-0 items-center gap-3 text-text">{brand}</a>
          <div className="hidden min-w-0 lg:block">{account}</div>
          <Button variant="quiet" className="lg:hidden" aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon name="menu" />Menu</Button>
        </div>
        <div className="mx-auto hidden max-w-6xl border-t border-line px-4 lg:block">{links}</div>
      </header>
      {open && (
        <Modal title="Menu" onClose={() => setOpen(false)} className="mr-0 ml-auto h-dvh max-h-dvh w-[min(19rem,88vw)] rounded-none">
          <div className="grid gap-4 p-4">
            <Button variant="quiet" className="justify-self-end" onClick={() => setOpen(false)}>Tutup</Button>
            {links}
            {account}
          </div>
        </Modal>
      )}
      <main id="isi" ref={main} tabIndex={-1} className="min-w-0 flex-1 outline-none">{children}</main>
      <footer className="mt-8 border-t border-line bg-panel">
        <div className="mx-auto max-w-6xl px-4 py-5 text-sm text-muted">{footer}</div>
      </footer>
    </div>
  )
}

/** Halaman biasa dengan judul. Judulnya juga dipasang di tab peramban. */
export function PageBody({ title, above, action, wide, children }: {
  title: string
  /** Baris kecil di atas judul, misalnya jalan kembali. */
  above?: ReactNode
  action?: ReactNode
  wide?: boolean
  children: ReactNode
}) {
  useEffect(() => {
    document.title = `${title} · ${SITE}`
  }, [title])
  return (
    <div className={`mx-auto grid gap-5 px-4 py-7 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          {above && <p className="mb-1 text-sm text-muted">{above}</p>}
          <h1 className="font-serif text-3xl leading-tight font-semibold break-words">{title}</h1>
        </div>
        {action}
      </div>
      {children}
    </div>
  )
}
