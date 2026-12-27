import { useState, type FormEvent } from 'react'
import { useAction, useData } from '../base/hooks.ts'
import { Button, Card, Input, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'

/** Lembaga dan ORCID di halaman akun. */
export function ProfileForm() {
  const { data, error: failed } = useData(api.profile)
  const [saved, setSaved] = useState(false)
  const { busy, error, run } = useAction()
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(async () => {
      await api.saveProfile({ affiliation: String(form.get('affiliation')), orcid: String(form.get('orcid')) || null })
      setSaved(true)
    })
  }
  return (
    <Card title="Lembaga dan ORCID">
      <Notice>{failed}</Notice>
      {data && (
        <form className="grid max-w-sm gap-3" onSubmit={submit} onChange={() => setSaved(false)}>
          <p className="text-sm text-muted">Dipakai untuk mengisi naskah baru dan memeriksa konflik kepentingan. Hanya editor yang bisa melihatnya.</p>
          <Input label="Lembaga" name="affiliation" defaultValue={data.affiliation} maxLength={120} />
          <Input label="ORCID (boleh kosong)" name="orcid" defaultValue={data.orcid ?? ''} maxLength={40} placeholder="0000-0000-0000-0000" />
          <Notice>{error}</Notice>
          <Notice tone="success">{saved && 'Tersimpan.'}</Notice>
          <Button type="submit" className="justify-self-start" disabled={busy}>Simpan</Button>
        </form>
      )}
    </Card>
  )
}
