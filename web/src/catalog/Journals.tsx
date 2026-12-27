import { useCallback } from 'react'
import type { Issue, Journal } from '../../../shared/api.ts'
import { useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Empty, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'
import { ArticleList } from './ArticleList.tsx'

export function JournalCards({ journals }: { journals: Journal[] }) {
  if (!journals.length) return <Empty>Belum ada jurnal.</Empty>
  return (
    <ul className="grid gap-3">
      {journals.map((journal) => (
        <li key={journal.id} className="rounded border border-l-4 border-line border-l-brand bg-panel p-4">
          <h3 className="font-serif text-lg font-semibold"><a href={`/jurnal/${journal.id}`} className="text-text hover:text-brand hover:underline">{journal.name}</a></h3>
          <p className="text-sm text-muted">{journal.issn ? `ISSN ${journal.issn}` : 'Belum ber-ISSN'} · {journal.articles} artikel</p>
          <p className="mt-2 text-sm">{journal.scope}</p>
        </li>
      ))}
    </ul>
  )
}

export function Journals() {
  const { data, error } = useData(api.journals)
  return <PageBody title="Jurnal"><Notice>{error}</Notice>{data && <JournalCards journals={data} />}</PageBody>
}

const issueName = ({ volume, number, year }: Issue) => `Vol. ${volume} No. ${number} (${year})`

export function JournalPage({ id }: { id: number }) {
  const { data, error } = useData(useCallback(() => api.journal(id), [id]))
  if (!data) return error ? <Missing>{error}</Missing> : null
  return (
    <PageBody title={data.name} above={<a href="/jurnal" className="underline">Semua jurnal</a>}>
      <p>{data.scope}</p>
      <p className="text-sm text-muted">Singkatan: {data.abbreviation} · {data.issn ? `ISSN ${data.issn}` : 'Belum ber-ISSN'}</p>
      <h2 className="font-serif text-xl font-semibold">Nomor terbitan</h2>
      {data.issues.length ? (
        <ul className="divide-y divide-line border-y border-line">
          {data.issues.map((issue) => (
            <li key={issue.id} className="flex flex-wrap justify-between gap-x-4 py-3">
              <a href={`/nomor/${issue.id}`} className="font-medium underline">{issueName(issue)}{issue.title && `: ${issue.title}`}</a>
              <span className="text-sm text-muted">{issue.articles} artikel</span>
            </li>
          ))}
        </ul>
      ) : <Empty>Belum ada nomor yang terbit.</Empty>}
    </PageBody>
  )
}

export function IssuePage({ id }: { id: number }) {
  const { data, error } = useData(useCallback(() => api.issue(id), [id]))
  if (!data) return error ? <Missing>{error}</Missing> : null
  return (
    <PageBody title={data.title || issueName(data)} above={<><a href={`/jurnal/${data.journal_id}`} className="underline">{data.journal}</a> · {issueName(data)}</>}>
      <ArticleList articles={data.contents} showJournal={false} empty="Nomor ini belum berisi artikel." />
    </PageBody>
  )
}

export function Missing({ children }: { children: string }) {
  return <PageBody title="Tidak ditemukan"><Notice>{children}</Notice><p><a href="/" className="underline">Kembali ke beranda</a></p></PageBody>
}
