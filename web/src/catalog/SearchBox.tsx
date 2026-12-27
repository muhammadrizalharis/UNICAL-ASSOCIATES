import type { FormEvent } from 'react'
import { navigate } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { Button } from '../base/ui.tsx'

/** Kotak cari. Isinya masuk ke alamat, jadi hasil pencarian bisa disimpan dan dibagikan. */
export function SearchBox({ value = '' }: { value?: string }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const q = String(new FormData(event.currentTarget).get('q')).trim()
    navigate(q ? `/cari?${new URLSearchParams({ q })}` : '/cari')
  }
  return (
    <form role="search" className="flex min-w-0 gap-2" onSubmit={submit}>
      <input
        key={value}
        name="q"
        type="search"
        aria-label="Cari artikel"
        placeholder="Judul, penulis, atau kata kunci"
        defaultValue={value}
        maxLength={200}
        className="min-w-0 flex-1 rounded border border-line bg-panel px-3 py-2 text-base placeholder:text-muted"
      />
      <Button type="submit"><Icon name="search" />Cari</Button>
    </form>
  )
}
