/** Tiga tindakan editor atas sebuah naskah: menugaskan, memutuskan, dan menerbitkan. */
import { useCallback, useState, type FormEvent } from 'react'
import { DECISIONS, type DecisionKind, type EditorManuscript } from '../../../shared/api.ts'
import { useAction, useData } from '../base/hooks.ts'
import { Button, Input, Notice, Select, TextArea } from '../base/ui.tsx'
import { api } from '../lib.ts'

interface Props {
  data: EditorManuscript
  onChanged: () => void
}

export function AssignForm({ data: { id }, onChanged }: Props) {
  const { data: people, error, reload } = useData(useCallback(() => api.candidates(id), [id]))
  const [days, setDays] = useState(14)
  const action = useAction()
  const assign = (reviewer: number) => action.run(async () => {
    await api.assign(id, reviewer, days)
    await reload()
    onChanged()
  })
  return (
    <div className="grid gap-3">
      <div className="max-w-52"><Input label="Batas waktu (hari)" type="number" min={1} max={90} value={days} onChange={(event) => setDays(Number(event.target.value))} /></div>
      <Notice>{error || action.error}</Notice>
      <ul className="divide-y divide-line">
        {people?.map((person) => (
          <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1 basis-52 text-sm">
              <b>{person.name}</b> · {person.active} tugas berjalan
              <span className="block text-muted">{person.affiliation || 'Lembaga belum diisi'}{person.orcid && ` · ORCID ${person.orcid}`}</span>
              {person.conflict && <span className="block text-danger">Tidak bisa ditugaskan: {person.conflict}.</span>}
              {!person.conflict && person.same_affiliation && <span className="block text-danger">Satu lembaga dengan penulis. Pertimbangkan orang lain.</span>}
            </div>
            <Button variant="quiet" disabled={action.busy || person.assigned || !!person.conflict} aria-label={`Tugaskan ${person.name}`} onClick={() => assign(person.id)}>
              {person.assigned ? 'Sudah ditugaskan' : 'Tugaskan'}
            </Button>
          </li>
        ))}
      </ul>
      {people?.length === 0 && <p className="text-sm text-muted">Belum ada akun peninjau. Minta admin mengangkatnya.</p>}
    </div>
  )
}

export function DecisionForm({ data: { id, actions }, onChanged }: Props) {
  const { busy, error, run } = useAction()
  const options = (Object.keys(DECISIONS) as DecisionKind[]).map((name) => ({ name, open: actions.includes(name) }))
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(async () => {
      await api.decide(id, form.get('decision') as DecisionKind, String(form.get('letter')))
      onChanged()
    })
  }
  return (
    <form className="grid gap-3" onSubmit={submit}>
      <Select label="Keputusan" name="decision" defaultValue="" required>
        <option value="" disabled>Pilih keputusan</option>
        {options.map(({ name, open }) => <option key={name} value={name} disabled={!open}>{DECISIONS[name]}{open ? '' : ' (tinjauannya belum cukup)'}</option>)}
      </Select>
      <TextArea label="Surat untuk penulis (jangan menyebut nama peninjau)" name="letter" rows={6} minLength={20} maxLength={8000} required />
      <Notice>{error}</Notice>
      <Button type="submit" className="justify-self-start" disabled={busy}>Kirim keputusan</Button>
      <p className="text-sm text-muted">Terima butuh 2 tinjauan selesai, minta revisi butuh 1, dan tolak bisa kapan saja. Tugas yang masih menunggu ikut dibatalkan.</p>
    </form>
  )
}

export function PublishForm({ data: { id, journal_id: journal }, onChanged }: Props) {
  const { data, error: failed } = useData(useCallback(() => api.journal(journal), [journal]))
  const { busy, error, run } = useAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const number = (name: string) => Number(form.get(name))
    void run(async () => {
      await api.publish(id, number('issue'), number('first'), number('last'))
      onChanged()
    })
  }
  if (data?.issues.length === 0) return <p>Jurnal ini belum punya nomor terbitan. Buka dulu di <a href="/redaksi" className="underline">Meja redaksi</a>.</p>
  return (
    <form className="grid gap-3 sm:grid-cols-4" onSubmit={submit}>
      <div className="sm:col-span-2">
        <Select label="Nomor terbitan" name="issue" required>
          {data?.issues.map((issue) => <option key={issue.id} value={issue.id}>Vol. {issue.volume} No. {issue.number} ({issue.year})</option>)}
        </Select>
      </div>
      <Input label="Halaman awal" name="first" type="number" min={1} required />
      <Input label="Halaman akhir" name="last" type="number" min={1} required />
      <div className="grid gap-2 sm:col-span-4">
        <Notice>{failed || error}</Notice>
        <Button type="submit" className="justify-self-start" disabled={busy}>Terbitkan</Button>
        <p className="text-sm text-muted">Artikel langsung terbuka untuk umum dan tidak bisa diubah lagi.</p>
      </div>
    </form>
  )
}
