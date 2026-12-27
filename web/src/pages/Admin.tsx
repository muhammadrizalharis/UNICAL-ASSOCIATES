import { useState, type FormEvent } from 'react'
import type { Journal } from '../../../shared/api.ts'
import type { User } from '../../../shared/base.ts'
import { Audit } from '../base/Audit.tsx'
import { useAction, useData } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Button, Card, Confirm, Input, Modal, Notice, TextArea } from '../base/ui.tsx'
import { Users } from '../base/Users.tsx'
import { api } from '../lib.ts'

function JournalForm({ journal, onDone, onClose }: { journal: Journal | null; onDone: () => void; onClose: () => void }) {
  const { busy, error, run } = useAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const text = (name: string) => String(form.get(name) ?? '').trim()
    void run(async () => {
      await api.saveJournal(journal?.id ?? null, text('code'), {
        name: text('name'), abbreviation: text('abbreviation'), issn: text('issn') || null, scope: text('scope'),
      })
      onDone()
    })
  }
  const title = journal ? 'Ubah jurnal' : 'Jurnal baru'
  return (
    <Modal title={title} onClose={onClose}>
      <form className="grid gap-3 p-5" onSubmit={submit}>
        <h2 className="font-serif text-lg font-semibold">{title}</h2>
        {!journal && <Input label="Kode (huruf kecil, dipakai di ID artikel)" name="code" minLength={2} maxLength={12} autoCapitalize="none" required />}
        <Input label="Nama jurnal" name="name" defaultValue={journal?.name} minLength={5} maxLength={120} required />
        <Input label="Singkatan" name="abbreviation" defaultValue={journal?.abbreviation} minLength={2} maxLength={60} required />
        <Input label="ISSN (boleh kosong)" name="issn" defaultValue={journal?.issn ?? ''} maxLength={9} placeholder="1234-5678" />
        <TextArea label="Cakupan" name="scope" defaultValue={journal?.scope} rows={4} minLength={10} maxLength={1000} required />
        <Notice>{error}</Notice>
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>Batal</Button>
          <Button type="submit" disabled={busy}>Simpan</Button>
        </div>
      </form>
    </Modal>
  )
}

function ManageJournals() {
  const { data, error, reload } = useData(api.journals)
  const [editing, setEditing] = useState<Journal | null | undefined>()
  const [removing, setRemoving] = useState<Journal>()
  const action = useAction()
  const done = () => {
    setEditing(undefined)
    void reload()
  }
  return (
    <Card title="Jurnal" action={<Button variant="quiet" onClick={() => setEditing(null)}><Icon name="plus" />Tambah jurnal</Button>}>
      <Notice>{error || action.error}</Notice>
      <ul className="divide-y divide-line">
        {data?.map((journal) => (
          <li key={journal.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1 basis-52">{journal.name}<span className="block text-sm text-muted">{journal.code} · {journal.issn ?? 'tanpa ISSN'} · {journal.articles} artikel</span></div>
            <div className="flex gap-1">
              <Button variant="quiet" aria-label={`Ubah ${journal.name}`} onClick={() => setEditing(journal)}>Ubah</Button>
              <Button variant="plain" aria-label={`Hapus ${journal.name}`} onClick={() => setRemoving(journal)}>Hapus</Button>
            </div>
          </li>
        ))}
      </ul>
      {editing !== undefined && <JournalForm journal={editing} onDone={done} onClose={() => setEditing(undefined)} />}
      {removing && (
        <Confirm
          title={`Hapus ${removing.name}?`} action="Hapus jurnal" busy={action.busy} onClose={() => setRemoving(undefined)}
          onConfirm={async () => {
            await action.run(() => api.removeJournal(removing.id))
            setRemoving(undefined)
            void reload()
          }}
        >
          Hanya jurnal yang belum punya nomor terbitan atau naskah yang bisa dihapus.
        </Confirm>
      )}
    </Card>
  )
}

export function Admin({ me }: { me: User }) {
  return (
    <PageBody title="Kelola">
      <ManageJournals />
      <Card title="Pengguna"><Users me={me} /></Card>
      <Card title="Catatan audit"><Audit /></Card>
      <p className="text-sm text-muted">Admin tidak bisa membaca naskah atau tinjauan. Nama peninjau juga tidak dicatat di audit.</p>
    </PageBody>
  )
}
