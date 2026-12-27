import { useCallback, type FormEvent } from 'react'
import type { Facet } from '../../../shared/api.ts'
import { navigate, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Input, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'
import { ArticleList } from './ArticleList.tsx'
import { SearchBox } from './SearchBox.tsx'

type Change = Record<string, string | null>

/** Alamat pencarian dengan sebagian saringannya diganti. Mengganti saringan selalu kembali ke halaman pertama. */
function linkTo(query: URLSearchParams, change: Change): string {
  const next = new URLSearchParams(query)
  next.delete('page')
  for (const [name, value] of Object.entries(change)) {
    if (value) next.set(name, value)
    else next.delete(name)
  }
  return `/cari${next.size ? `?${next}` : ''}`
}

function Facets({ title, facets, link }: { title: string; facets: Facet[]; link: (value: string) => string }) {
  if (!facets.length) return null
  return (
    <section>
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      <ul className="text-sm">
        {facets.map(({ value, label, count }) => (
          <li key={value} className="flex justify-between gap-2 py-0.5"><a href={link(value)} className="min-w-0 break-words hover:underline">{label}</a><span className="text-muted">{count}</span></li>
        ))}
      </ul>
    </section>
  )
}

const FILTERS = { author: 'Penulis', keyword: 'Kata kunci', journal: 'Jurnal', from: 'Dari tahun', to: 'Sampai tahun' }

export function SearchPage({ query }: { query: URLSearchParams }) {
  const address = query.toString()
  const { data, error } = useData(useCallback(() => api.search(address), [address]))
  const link = (change: Change) => linkTo(query, change)
  const active = Object.entries(FILTERS).filter(([name]) => query.get(name))

  function filter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigate(link(Object.fromEntries(new FormData(event.currentTarget)) as Change))
  }

  const journalName = data?.facets.journal.find(({ value }) => value === query.get('journal'))?.label
  return (
    <PageBody wide title="Cari artikel">
      <SearchBox value={query.get('q') ?? ''} />
      {active.length > 0 && (
        <ul className="flex flex-wrap gap-2 text-sm" aria-label="Saringan aktif">
          {active.map(([name, label]) => (
            <li key={name}>
              <a href={link({ [name]: null })} className="inline-block rounded-full border border-brand bg-panel px-3 py-1 hover:bg-raised">
                {label}: {name === 'journal' ? journalName ?? query.get(name) : query.get(name)} <span aria-hidden="true">×</span><span className="sr-only">, hapus</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <Notice>{error}</Notice>
      {data?.suggestion && <p>Mungkin maksud Anda: <a href={link({ q: data.suggestion })} className="font-semibold underline">{data.suggestion}</a></p>}
      {data && (
        <div className="grid gap-8 lg:grid-cols-[1fr_17rem]">
          <section className="min-w-0">
            <p role="status" className="mb-2 text-sm text-muted">{data.total} artikel{query.get('q') ? ', dari yang paling cocok' : ', dari yang terbaru'}</p>
            <ArticleList articles={data.articles} empty="Tidak ada artikel yang cocok. Coba kata lain atau hapus saringannya." />
            {data.pages > 1 && (
              <nav aria-label="Halaman hasil" className="mt-4 flex flex-wrap items-center gap-4 text-sm">
                {data.page > 1 && <a href={link({ page: String(data.page - 1) })} className="underline">Sebelumnya</a>}
                <span className="text-muted">Halaman {data.page} dari {data.pages}</span>
                {data.page < data.pages && <a href={link({ page: String(data.page + 1) })} className="underline">Berikutnya</a>}
              </nav>
            )}
          </section>
          <aside className="min-w-0">
            <Card title="Saring">
              <div className="grid gap-4">
                <form key={address} className="grid gap-3" onSubmit={filter}>
                  <Input label="Nama penulis" name="author" maxLength={100} defaultValue={query.get('author') ?? ''} />
                  <div className="grid grid-cols-2 gap-2">
                    <Input label="Dari tahun" name="from" type="number" min={1900} max={2100} defaultValue={query.get('from') ?? ''} />
                    <Input label="Sampai tahun" name="to" type="number" min={1900} max={2100} defaultValue={query.get('to') ?? ''} />
                  </div>
                  <Button type="submit" variant="quiet">Terapkan</Button>
                </form>
                <Facets title="Tahun" facets={data.facets.year} link={(value) => link({ from: value, to: value })} />
                <Facets title="Jurnal" facets={data.facets.journal} link={(value) => link({ journal: value })} />
                <Facets title="Kata kunci" facets={data.facets.keyword} link={(value) => link({ keyword: value })} />
              </div>
            </Card>
          </aside>
        </div>
      )}
    </PageBody>
  )
}
