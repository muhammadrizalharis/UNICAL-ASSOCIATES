import { useState, type FormEvent } from 'react'
import type { AuthorManuscript, Draft, Finding } from '../../../shared/api.ts'
import { navigate, useAction, useData } from '../base/hooks.ts'
import { Button, Card, Confirm, Input, Notice, Select, TextArea } from '../base/ui.tsx'
import { api } from '../lib.ts'
import { Markdown } from '../markdown/render.ts'
import { AuthorFields } from './AuthorFields.tsx'

const splitKeywords = (text: string) => text.split(/[,;]/).map((word) => word.trim()).filter(Boolean)

function Findings({ findings }: { findings: Finding[] }) {
  if (!findings.length) return <Notice tone="success">Tidak ada yang perlu diperbaiki.</Notice>
  return (
    <ul className="grid gap-2 text-sm" aria-label="Hasil pemeriksaan">
      {findings.map(({ level, message }) => (
        <li key={message} className={`border-l-4 bg-panel px-3 py-2 ${level === 'error' ? 'border-danger' : 'border-line'}`}>
          <b className={level === 'error' ? 'text-danger' : 'text-muted'}>{level === 'error' ? 'Harus diperbaiki' : 'Perlu dilihat'}:</b> {message}
        </li>
      ))}
    </ul>
  )
}

/** Isian konsep dan revisi. `current` kosong berarti naskah baru. */
export function DraftForm({ initial, current, onChanged }: { initial: Draft; current?: AuthorManuscript; onChanged?: () => void }) {
  const { data: journals } = useData(api.journals)
  const [draft, setDraft] = useState(initial)
  const [keywords, setKeywords] = useState(initial.keywords.join(', '))
  const [preview, setPreview] = useState(false)
  const [saved, setSaved] = useState('')
  const [findings, setFindings] = useState<Finding[]>()
  const [asking, setAsking] = useState(false)
  const { busy, error, run } = useAction()
  const revising = current?.status === 'revision'

  function change(part: Partial<Draft>) {
    setDraft({ ...draft, ...part })
    setSaved('')
  }

  const save = () => api.saveDraft(current?.id ?? null, { ...draft, keywords: splitKeywords(keywords), journal_id: draft.journal_id || journals![0]!.id })

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const { id } = await save()
      setSaved('Tersimpan.')
      if (!current) navigate(`/naskah/${id}`, true)
    })
  }

  const check = () => run(async () => {
    await save()
    setFindings(await api.checkDraft(current!.id))
  })

  const send = async () => {
    const sent = await run(async () => {
      await save()
      await api.submit(current!.id)
      onChanged!()
    })
    if (!sent) setAsking(false)
  }

  if (journals?.length === 0) return <Notice>Belum ada jurnal yang menerima naskah. Hubungi admin.</Notice>
  return (
    <Card>
      <form className="grid gap-5" onSubmit={submit}>
        <Select label="Jurnal tujuan" value={draft.journal_id} disabled={revising} onChange={(event) => change({ journal_id: Number(event.target.value) })}>
          {journals?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </Select>
        <Input label="Judul" value={draft.title} maxLength={250} required onChange={(event) => change({ title: event.target.value })} />
        <TextArea label="Abstrak (30–300 kata)" rows={6} value={draft.abstract} maxLength={4000} onChange={(event) => change({ abstract: event.target.value })} />
        <Input label="Kata kunci, dipisah koma (3–8)" value={keywords} onChange={(event) => { setKeywords(event.target.value); setSaved('') }} />
        <AuthorFields authors={draft.authors} locked={revising} onChange={(authors) => change({ authors })} />
        <div className="grid min-w-0 gap-2">
          {preview ? (
            <div className="min-w-0 rounded border border-line p-4"><Markdown source={draft.body || '*Belum ada isi.*'} /></div>
          ) : (
            <TextArea label="Isi naskah (Markdown)" rows={18} value={draft.body} maxLength={60_000} onChange={(event) => change({ body: event.target.value })} />
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>## Judul bagian · **tebal** · *miring* · - daftar · | tabel |</span>
            <Button variant="quiet" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? 'Tulis lagi' : 'Lihat hasilnya'}</Button>
          </div>
        </div>
        {revising && (
          <TextArea label="Tanggapan atas tinjauan (dibaca peninjau)" rows={6} value={draft.reply} maxLength={8000} onChange={(event) => change({ reply: event.target.value })} />
        )}
        {findings && <Findings findings={findings} />}
        <Notice>{error}</Notice>
        <Notice tone="success">{saved}</Notice>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" variant={current ? 'quiet' : 'primary'} disabled={busy || !journals}>Simpan konsep</Button>
          {current && <Button variant="quiet" disabled={busy} onClick={check}>Simpan dan periksa</Button>}
          {current && <Button disabled={busy} onClick={() => setAsking(true)}>{revising ? 'Kirim revisi' : 'Kirim ke editor'}</Button>}
        </div>
      </form>
      {asking && (
        <Confirm title={revising ? 'Kirim revisi ini?' : 'Kirim naskah ini?'} action="Kirim" busy={busy} onClose={() => setAsking(false)} onConfirm={send}>
          Setelah dikirim, versi ini tidak bisa diubah. {!revising && 'Jurnal dan daftar penulisnya juga terkunci.'}
        </Confirm>
      )}
    </Card>
  )
}
