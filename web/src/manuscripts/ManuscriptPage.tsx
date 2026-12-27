import { useCallback, useState } from 'react'
import { STATUS, type AuthorManuscript, type Draft, type Status } from '../../../shared/api.ts'
import type { User } from '../../../shared/base.ts'
import { navigate, useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Confirm, Notice, Tag } from '../base/ui.tsx'
import { Missing } from '../catalog/Journals.tsx'
import { api } from '../lib.ts'
import { DraftForm } from './DraftForm.tsx'
import { Decisions, Versions } from './History.tsx'

const BACK = <a href="/naskah" className="underline">Naskah saya</a>

export function NewManuscript({ user }: { user: User }) {
  const { data: profile, error } = useData(api.profile)
  if (!profile) return <Notice>{error}</Notice>
  const initial: Draft = {
    journal_id: 0, title: '', abstract: '', keywords: [], reply: '',
    body: '## Pendahuluan\n\n\n\n## Metode\n\n\n\n## Hasil\n\n\n\n## Simpulan\n\n\n\n## Daftar Pustaka\n\n',
    authors: [{ name: user.name, ...profile }],
  }
  return <PageBody title="Naskah baru" above={BACK}><DraftForm initial={initial} /></PageBody>
}

const NEXT: Record<Status, string> = {
  draft: 'Konsep ini baru terlihat oleh Anda.',
  submitted: 'Naskah sedang menunggu editor.',
  in_review: 'Naskah sedang ditinjau. Catatan peninjau terlihat setelah editor memutuskan.',
  revision: 'Editor meminta revisi. Perbaiki isian di bawah, tulis tanggapan, lalu kirim lagi.',
  accepted: 'Naskah diterima dan menunggu nomor terbitan.',
  rejected: 'Naskah tidak diterima.',
  published: 'Naskah sudah terbit.',
  withdrawn: 'Naskah sudah Anda tarik.',
}

/** Konsep dihapus sepenuhnya, sedangkan naskah yang pernah dikirim hanya ditarik. */
function Leave({ data: { id, status, actions }, onChanged }: { data: AuthorManuscript; onChanged: () => void }) {
  const [asking, setAsking] = useState(false)
  const { busy, error, run } = useAction()
  const draft = status === 'draft'
  if (!draft && !actions.includes('withdraw')) return null
  const name = draft ? 'Hapus konsep' : 'Tarik naskah'
  const leave = async () => {
    const done = await run(() => (draft ? api.deleteDraft(id) : api.withdraw(id)))
    setAsking(false)
    if (done && draft) navigate('/naskah', true)
    else if (done) onChanged()
  }
  return (
    <div className="grid justify-items-start gap-2">
      <Notice>{error}</Notice>
      <Button variant="danger" onClick={() => setAsking(true)}>{name}</Button>
      {asking && (
        <Confirm title={`${name} ini?`} action={name} busy={busy} onClose={() => setAsking(false)} onConfirm={leave}>
          {draft ? 'Isinya hilang selamanya.' : 'Tinjauan yang berjalan dihentikan, dan naskah ini tidak bisa dilanjutkan lagi.'}
        </Confirm>
      )}
    </div>
  )
}

export function ManuscriptPage({ id }: { id: number }) {
  const { data, error, reload } = useData(useCallback(() => api.manuscript(id), [id]))
  if (!data) return error ? <Missing>{error}</Missing> : null
  const { status, versions, reviews } = data
  const { number, submitted_at: submitted, ...content } = versions.at(-1)!
  const sent = versions.filter(({ submitted_at: at }) => at !== null)
  const notes = (version: number) => {
    const mine = reviews.filter((review) => review.version === version)
    return mine.length > 0 && (
      <ul className="mt-4 grid gap-3" aria-label={`Catatan peninjau versi ${version}`}>
        {mine.map(({ label, comments }) => (
          <li key={label} className="border-l-4 border-line pl-4"><b className="text-sm">{label}</b><p className="font-serif whitespace-pre-line">{comments}</p></li>
        ))}
      </ul>
    )
  }
  return (
    <PageBody title={data.title} above={<>{BACK} · {data.journal}</>} action={<Tag>{STATUS[status]}</Tag>}>
      <p role="status">{NEXT[status]} {data.article_id && <a href={`/artikel/${data.article_id}`} className="font-medium underline">Buka artikelnya</a>}</p>
      <Decisions decisions={data.decisions}>{notes}</Decisions>
      {submitted === null && (
        <DraftForm key={number} initial={{ ...content, journal_id: data.journal_id, authors: data.authors }} current={data} onChanged={reload} />
      )}
      {sent.length > 0 && <Versions key={sent.length} versions={sent} />}
      <Leave data={data} onChanged={reload} />
    </PageBody>
  )
}
