import { useCallback, useState } from 'react'
import type { Article, Segment } from '../../../shared/api.ts'
import { day } from '../base/format.ts'
import { useData } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card } from '../base/ui.tsx'
import { api } from '../lib.ts'
import { Markdown } from '../markdown/render.ts'
import { Authors } from './ArticleList.tsx'
import { Missing } from './Journals.tsx'

function Citation({ name, segments }: { name: string; segments: Segment[] }) {
  const [copied, setCopied] = useState(false)
  const copy = () => navigator.clipboard.writeText(segments.map(({ text }) => text).join('')).then(() => setCopied(true))
  return (
    <div className="grid gap-1">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{name}</h3>
        <Button variant="plain" aria-label={`Salin sitasi ${name}`} onClick={copy}><Icon name="copy" />{copied ? 'Tersalin' : 'Salin'}</Button>
      </div>
      <p className="font-serif text-sm break-words">{segments.map(({ text, italic }, i) => (italic ? <i key={i}>{text}</i> : text))}</p>
    </div>
  )
}

function Cite({ article: { id, citations } }: { article: Article }) {
  return (
    <Card title="Kutip artikel ini">
      <div className="grid gap-4">
        <Citation name="APA" segments={citations.apa} />
        <Citation name="IEEE" segments={citations.ieee} />
        <p className="flex flex-wrap gap-2">
          {(['bib', 'ris'] as const).map((format) => (
            <a key={format} href={`/api/articles/${id}/citation?format=${format}`} download className="inline-flex min-h-9 items-center gap-2 rounded border border-line px-3 text-sm hover:bg-raised">
              <Icon name="download" />{format === 'bib' ? 'BibTeX' : 'RIS'}
            </a>
          ))}
        </p>
      </div>
    </Card>
  )
}

export function ArticlePage({ id }: { id: number }) {
  const { data, error } = useData(useCallback(() => api.article(id), [id]))
  if (!data) return error ? <Missing>{error}</Missing> : null
  return (
    <PageBody
      wide
      title={data.title}
      above={<><a href={`/jurnal/${data.journal_id}`} className="underline">{data.journal}</a> · <a href={`/nomor/${data.issue_id}`} className="underline">Vol. {data.volume} No. {data.number} ({data.year})</a></>}
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
        <article className="grid min-w-0 content-start gap-5">
          <div className="grid gap-1 border-b border-line pb-4">
            <p className="text-lg"><Authors authors={data.authors} /></p>
            <ul className="text-sm text-muted">
              {data.authors.map(({ id: person, name, affiliation, orcid }) => <li key={person}>{name}: {affiliation}{orcid && ` · ORCID ${orcid}`}</li>)}
            </ul>
          </div>
          <section className="border-l-4 border-brand bg-panel p-4 sm:p-5">
            <h2 className="mb-2 font-serif text-lg font-semibold">Abstrak</h2>
            <p className="font-serif leading-relaxed">{data.abstract}</p>
            <p className="mt-3 text-sm">
              <b className="font-semibold">Kata kunci:</b>{' '}
              {data.keywords.map((keyword, i) => (
                <span key={keyword}>{i > 0 && '; '}<a href={`/cari?${new URLSearchParams({ keyword })}`} className="hover:underline">{keyword}</a></span>
              ))}
            </p>
          </section>
          <Markdown source={data.body} />
        </article>
        <aside className="grid min-w-0 content-start gap-4">
          <Card title="Keterangan">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">Terbit</dt><dd>{day(data.published_at)}</dd>
              <dt className="text-muted">Halaman</dt><dd>{data.first_page}–{data.last_page}</dd>
              {data.issn && <><dt className="text-muted">ISSN</dt><dd>{data.issn}</dd></>}
              <dt className="text-muted">ID lokal</dt><dd className="break-all">{data.local_id}</dd>
            </dl>
            <p className="mt-2 text-xs text-muted">ID lokal hanya berlaku di situs ini dan bukan DOI.</p>
          </Card>
          <Cite article={data} />
        </aside>
      </div>
    </PageBody>
  )
}
