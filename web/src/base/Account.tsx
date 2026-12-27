import { useState, type FormEvent, type ReactNode } from 'react'
import { ROLES, type User } from '../../../shared/base.ts'
import { baseApi } from './api.ts'
import { dateTime } from './format.ts'
import { useAction } from './hooks.ts'
import { PageBody } from './Shell.tsx'
import { Button, Card, Confirm, Input, Notice } from './ui.tsx'

function PasswordForm() {
  const [done, setDone] = useState(false)
  const { busy, error, run } = useAction()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const saved = await run(() => baseApi.changePassword(String(data.get('old')), String(data.get('new'))))
    setDone(saved)
    if (saved) form.reset()
  }

  return (
    <form className="grid max-w-sm gap-3" onSubmit={submit} onChange={() => setDone(false)}>
      <Input label="Kata sandi sekarang" name="old" type="password" autoComplete="current-password" required />
      <Input label="Kata sandi baru (minimal 10 huruf)" name="new" type="password" autoComplete="new-password" minLength={10} required />
      <Notice>{error}</Notice>
      <Notice tone="success">{done && 'Kata sandi diganti. Perangkat lain sudah dikeluarkan.'}</Notice>
      <Button type="submit" className="justify-self-start" disabled={busy}>Ganti kata sandi</Button>
    </form>
  )
}

function OtherSessions() {
  const [closed, setClosed] = useState<number>()
  const { busy, error, run } = useAction()
  return (
    <div className="grid justify-items-start gap-3">
      <p className="text-sm text-muted">Pakai ini bila Anda lupa keluar di komputer lain.</p>
      <Notice>{error}</Notice>
      <Notice tone="success">{closed !== undefined && `${closed} perangkat lain dikeluarkan.`}</Notice>
      <Button variant="quiet" disabled={busy} onClick={() => run(async () => setClosed((await baseApi.logoutOthers()).closed))}>
        Keluarkan perangkat lain
      </Button>
    </div>
  )
}

function RemoveAccount({ data, onRemoved }: { data: string; onRemoved: () => void }) {
  const [password, setPassword] = useState('')
  const [asking, setAsking] = useState(false)
  const { busy, error, run } = useAction()
  return (
    <form className="grid max-w-sm gap-3" onSubmit={(event) => { event.preventDefault(); setAsking(true) }}>
      <p className="text-sm text-muted">{data} ikut terhapus dan tidak bisa dikembalikan.</p>
      <Input label="Kata sandi untuk menghapus" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      <Notice>{error}</Notice>
      <Button type="submit" variant="danger" className="justify-self-start">Hapus akun</Button>
      {asking && (
        <Confirm
          title="Hapus akun ini?"
          action="Hapus selamanya"
          busy={busy}
          onClose={() => setAsking(false)}
          onConfirm={async () => {
            if (await run(() => baseApi.removeAccount(password))) onRemoved()
            else setAsking(false)
          }}
        >
          {data} ikut terhapus. Tindakan ini tidak bisa dibatalkan.
        </Confirm>
      )}
    </form>
  )
}

/** `data` menyebut apa saja yang ikut terhapus bersama akunnya. `children` diletakkan setelah kartu nama. */
export function Account({ user, data, onRemoved, children }: { user: User; data: string; onRemoved: () => void; children?: ReactNode }) {
  return (
    <PageBody title="Akun">
      <Card title={user.name}>
        <p className="text-sm text-muted">
          {user.username} · {ROLES[user.role]} · sejak {dateTime(user.created_at)}
        </p>
      </Card>
      {children}
      <Card title="Kata sandi"><PasswordForm /></Card>
      <Card title="Perangkat lain"><OtherSessions /></Card>
      <Card title="Hapus akun"><RemoveAccount data={data} onRemoved={onRemoved} /></Card>
    </PageBody>
  )
}
