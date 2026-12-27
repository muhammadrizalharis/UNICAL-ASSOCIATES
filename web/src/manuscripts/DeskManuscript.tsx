import { useCallback } from 'react'
import { REVIEW_STATUS, STATUS, type EditorReview } from '../../../shared/api.ts'
import { day } from '../base/format.ts'
import { useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Notice, Tag } from '../base/ui.tsx'
import { Missing } from '../catalog/Journals.tsx'
import { api } from '../lib.ts'
import { AssignForm, DecisionForm, PublishForm } from './DeskForms.tsx'
import { Decisions, Versions } from './History.tsx'
import { Answer } from './ReviewPage.tsx'

function Assignment({ review, onChanged }: { review: EditorReview; onChanged: () => void }) {
  const { busy, error, run } = useAction()
  const name = review.reviewer ?? '(akun dihapus)'
  const cancel = () => run(async () => {
    await api.cancelReview(review.id)
    onChanged()
  })
  return (
    <li className="grid gap-2 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="min-w-0"><b>{name}</b> <span className="text-sm text-muted">· versi {review.version} · batas {day(review.due_at)}</span></span>
        <span className="flex items-center gap-2">
          <Tag>{REVIEW_STATUS[review.status]}</Tag>
          {review.status === 'waiting' && <Button variant="plain" disabled={busy} aria-label={`Batalkan tugas ${name}`} onClick={cancel}>Batalkan</Button>}
        </span>
      </div>
      {review.reason && <p className="text-sm text-muted">Alasan: {review.reason}</p>}
      {review.answer && <Answer answer={review.answer} />}
      <Notice>{error}</Notice>
    </li>
  )
}

export function DeskManuscript({ id }: { id: number }) {
  const { data, error, reload } = useData(useCallback(() => api.deskManuscript(id), [id]))
  if (!data) return error ? <Missing>{error}</Missing> : null
  const can = (action: 'assign' | 'reject' | 'publish') => data.actions.includes(action)
  return (
    <PageBody
      wide title={data.title} action={<Tag>{STATUS[data.status]}</Tag>}
      above={<><a href="/redaksi" className="underline">Meja redaksi</a> · #{id} · {data.journal}</>}
    >
      {data.article_id && <p><a href={`/artikel/${data.article_id}`} className="font-medium underline">Buka artikel yang terbit</a></p>}
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_26rem]">
        <div className="grid min-w-0 gap-5 lg:order-2">
          {can('publish') && <Card title="Terbitkan"><PublishForm data={data} onChanged={reload} /></Card>}
          <Card title="Penulis">
            <ul className="grid gap-2 text-sm">
              {data.people.map(({ name, affiliation, orcid }) => <li key={name}><b>{name}</b><span className="block text-muted">{affiliation}{orcid && ` · ORCID ${orcid}`}</span></li>)}
            </ul>
            <p className="mt-2 text-xs text-muted">Tidak terlihat oleh peninjau.</p>
          </Card>
          {data.similar.length > 0 && (
            <Card title="Judul yang mirip">
              <ul className="grid gap-2 text-sm">{data.similar.map(({ title, source, score }) => <li key={title + source}>{title} <span className="text-muted">({source}, {Math.round(score * 100)}% mirip)</span></li>)}</ul>
            </Card>
          )}
          <Card title="Peninjau">
            {data.assignments.length === 0 && <p className="text-sm text-muted">Belum ada yang ditugaskan.</p>}
            <ul className="divide-y divide-line">{data.assignments.map((review) => <Assignment key={review.id} review={review} onChanged={reload} />)}</ul>
          </Card>
          {can('assign') && <Card title="Tugaskan peninjau"><AssignForm data={data} onChanged={reload} /></Card>}
          {can('reject') && <Card title="Putuskan"><DecisionForm data={data} onChanged={reload} /></Card>}
        </div>
        <div className="grid min-w-0 gap-5">
          <Decisions decisions={data.decisions} />
          <Versions key={data.versions.length} versions={data.versions} />
        </div>
      </div>
    </PageBody>
  )
}
