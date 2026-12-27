import { useState, type FormEvent } from 'react'
import { STATUS, type EditorSummary, type Status } from '../../../shared/api.ts'
import { day } from '../base/format.ts'
import { useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Empty, Input, Notice, Select, Tag } from '../base/ui.tsx'
import { api } from '../lib.ts'

/** Apa yang perlu dilakukan editor, atau null bila naskahnya sedang menunggu orang lain. */
function todo({ status, reviews: { done, waiting, overdue } }: EditorSummary): string | null {
  if (status === 'submitted') return 'Tugaskan peninjau atau putuskan'
  if (status === 'accepted') return 'Terbitkan ke sebuah nomor'
  if (status !== 'in_review') return null
  if (overdue) return `${overdue} tinjauan terlambat`
  return waiting ? null : `${done} tinjauan masuk, siap diputuskan`
}

const VIEWS = {
  todo: { label: 'Perlu tindakan', keep: (row: EditorSummary) => todo(row) !== null },
  waiting: { label: 'Menunggu orang lain', keep: (row: EditorSummary) => todo(row) === null && ['in_review', 'revision'].includes(row.status) },
  finished: { label: 'Selesai', keep: ({ status }: EditorSummary) => (['published', 'rejected', 'withdrawn'] as Status[]).includes(status) },
}
type View = keyof typeof VIEWS

function IssueForm() {
  const { data: journals } = useData(api.journals)
  const [done, setDone] = useState('')
  const { busy, error, run } = useAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const number = (name: string) => Number(data.get(name))
    void run(async () => {
      setDone('')
      const issue = await api.addIssue({
        journal_id: number('journal'), volume: number('volume'), number: number('number'), year: number('year'), title: String(data.get('title')),
      })
      setDone(`Vol. ${issue.volume} No. ${issue.number} dibuka.`)
      form.reset()
    })
  }
  return (
    <form className="grid items-end gap-3 sm:grid-cols-6" onSubmit={submit}>
      <div className="sm:col-span-6"><Select label="Jurnal" name="journal" required>{journals?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</Select></div>
      <div className="sm:col-span-2"><Input label="Volume" name="volume" type="number" min={1} max={1000} required /></div>
      <div className="sm:col-span-2"><Input label="Nomor" name="number" type="number" min={1} max={100} required /></div>
      <div className="sm:col-span-2"><Input label="Tahun" name="year" type="number" min={1900} max={2100} defaultValue={new Date().getFullYear()} required /></div>
      <div className="sm:col-span-6"><Input label="Tema (boleh kosong)" name="title" maxLength={120} /></div>
      <div className="grid gap-2 sm:col-span-6">
        <Notice>{error}</Notice>
        <Notice tone="success">{done}</Notice>
        <Button type="submit" variant="quiet" className="justify-self-start" disabled={busy}>Buka nomor terbitan</Button>
      </div>
    </form>
  )
}

export function Desk() {
  const { data, error } = useData(api.desk)
  const [view, setView] = useState<View>('todo')
  const rows = data?.filter(VIEWS[view].keep)
  return (
    <PageBody wide title="Meja redaksi">
      <Notice>{error}</Notice>
      <div role="group" aria-label="Pilih daftar naskah" className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(VIEWS) as View[]).map((name) => (
          <button
            key={name} type="button" aria-pressed={view === name} onClick={() => setView(name)}
            className="flex cursor-pointer items-baseline justify-between gap-2 rounded border border-line bg-panel p-4 text-left hover:bg-raised aria-pressed:border-brand aria-pressed:bg-raised sm:flex-col-reverse sm:items-start"
          >
            <span className="text-sm">{VIEWS[name].label}</span>
            <b className="font-serif text-3xl">{data?.filter(VIEWS[name].keep).length ?? '–'}</b>
          </button>
        ))}
      </div>
      {rows?.length === 0 && <Empty>Tidak ada naskah di daftar ini.</Empty>}
      <ul className="grid gap-3">
        {rows?.map((row) => (
          <li key={row.id} className="flex flex-wrap items-start justify-between gap-3 rounded border border-line bg-panel p-4">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="font-serif text-lg font-semibold break-words"><a href={`/redaksi/${row.id}`} className="text-text hover:text-brand hover:underline">{row.title}</a></h2>
              <p className="text-sm">{row.authors.join(', ')}</p>
              <p className="text-sm text-muted">#{row.id} · {row.journal} · versi {row.version} · sejak {day(row.updated_at)}</p>
              {todo(row) && <p className={`mt-1 text-sm font-semibold ${row.reviews.overdue ? 'text-danger' : 'text-good'}`}>{todo(row)}</p>}
            </div>
            <Tag>{STATUS[row.status]}</Tag>
          </li>
        ))}
      </ul>
      <Card title="Nomor terbitan baru"><IssueForm /></Card>
      <p className="text-sm text-muted">Naskah yang Anda tulis sendiri tidak muncul di sini. Editor lain yang menanganinya.</p>
    </PageBody>
  )
}
