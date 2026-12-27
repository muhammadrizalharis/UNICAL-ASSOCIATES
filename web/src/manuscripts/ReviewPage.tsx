import { useCallback, useState, type FormEvent } from 'react'
import { DECISIONS, type DecisionKind, type ReviewAnswer } from '../../../shared/api.ts'
import { day } from '../base/format.ts'
import { navigate, useAction, useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Input, Notice, Select, TextArea } from '../base/ui.tsx'
import { Missing } from '../catalog/Journals.tsx'
import { api } from '../lib.ts'
import { Paper } from './History.tsx'

export const SCORES = { originality: 'Kebaruan', method: 'Metode', clarity: 'Kejelasan' } as const
const LEVELS = ['Sangat kurang', 'Kurang', 'Cukup', 'Baik', 'Sangat baik']

/** Hasil tinjauan yang sudah dikirim. */
export function Answer({ answer }: { answer: ReviewAnswer }) {
  return (
    <div className="grid gap-2 text-sm">
      <p>
        <b>Rekomendasi: {DECISIONS[answer.recommendation].toLowerCase()}.</b>{' '}
        {Object.entries(SCORES).map(([name, label]) => `${label} ${answer[name as keyof typeof SCORES]}/5`).join(' · ')}
      </p>
      <p className="font-serif text-base whitespace-pre-line">{answer.comments}</p>
      {answer.private_comments && <p className="text-muted"><b>Hanya untuk editor:</b> <span className="whitespace-pre-line">{answer.private_comments}</span></p>}
    </div>
  )
}

function AnswerForm({ id, onSent }: { id: number; onSent: () => void }) {
  const { busy, error, run } = useAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name))
    void run(async () => {
      await api.sendReview(id, {
        recommendation: text('recommendation') as DecisionKind,
        originality: Number(text('originality')), method: Number(text('method')), clarity: Number(text('clarity')),
        comments: text('comments'), private_comments: text('private_comments'),
      })
      onSent()
    })
  }
  return (
    <form className="grid gap-4" onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-3">
        {Object.entries(SCORES).map(([name, label]) => (
          <Select key={name} label={label} name={name} defaultValue="" required>
            <option value="" disabled>Pilih nilai</option>
            {LEVELS.map((level, i) => <option key={level} value={i + 1}>{i + 1}: {level}</option>)}
          </Select>
        ))}
      </div>
      <Select label="Rekomendasi" name="recommendation" defaultValue="" required>
        <option value="" disabled>Pilih rekomendasi</option>
        {Object.entries(DECISIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Select>
      <TextArea label="Catatan untuk penulis (jangan menulis nama Anda)" name="comments" rows={7} minLength={20} maxLength={8000} required />
      <TextArea label="Catatan untuk editor saja (boleh kosong)" name="private_comments" rows={3} maxLength={4000} />
      <Notice>{error}</Notice>
      <Button type="submit" className="justify-self-start" disabled={busy}>Kirim tinjauan</Button>
      <p className="text-sm text-muted">Tinjauan yang sudah dikirim tidak bisa diubah.</p>
    </form>
  )
}

function Decline({ id }: { id: number }) {
  const [reason, setReason] = useState('')
  const { busy, error, run } = useAction()
  async function submit(event: FormEvent) {
    event.preventDefault()
    if (await run(() => api.declineReview(id, reason))) navigate('/tinjauan')
  }
  return (
    <form className="grid gap-3" onSubmit={submit}>
      <p className="text-sm text-muted">Tolak bila Anda mengenali penulisnya, punya kepentingan, atau tidak sempat. Naskahnya tidak bisa dibuka lagi.</p>
      <Input label="Alasan menolak" value={reason} maxLength={300} required onChange={(event) => setReason(event.target.value)} />
      <Notice>{error}</Notice>
      <Button type="submit" variant="danger" className="justify-self-start" disabled={busy}>Tolak tugas ini</Button>
    </form>
  )
}

export function ReviewPage({ id }: { id: number }) {
  const { data, error, reload } = useData(useCallback(() => api.review(id), [id]))
  if (!data) return error ? <Missing>{error}</Missing> : null
  return (
    <PageBody title={data.title} above={<><a href="/tinjauan" className="underline">Tugas tinjauan</a> · {data.journal} · versi {data.version}</>}>
      <p className="text-sm text-muted">Penulis disembunyikan · batas waktu {day(data.due_at)}</p>
      <Card title="Naskah"><Paper content={data} /></Card>
      {data.answer ? (
        <Card title="Tinjauan Anda"><Answer answer={data.answer} /></Card>
      ) : (
        <>
          <Card title="Tinjauan Anda"><AnswerForm id={id} onSent={reload} /></Card>
          <Card title="Tidak bisa meninjau?"><Decline id={id} /></Card>
        </>
      )}
    </PageBody>
  )
}
