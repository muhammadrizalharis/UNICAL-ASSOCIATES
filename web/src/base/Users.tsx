import { ROLES, type Role, type User } from '../../../shared/base.ts'
import { baseApi } from './api.ts'
import { dateTime } from './format.ts'
import { useAction, useData } from './hooks.ts'
import { Button, Notice, Select } from './ui.tsx'

/** Daftar akun untuk admin: ubah peran, aktifkan, dan nonaktifkan. */
export function Users({ me }: { me: User }) {
  const { data, error, reload } = useData(baseApi.users)
  const action = useAction()
  const change = (user: User, role: Role, active: boolean) => action.run(async () => {
    await baseApi.updateUser(user.id, role, active)
    await reload()
  })
  return (
    <>
      <Notice>{error || action.error}</Notice>
      <ul className="divide-y divide-line">
        {data?.map((user) => (
          <li key={user.id} className="flex flex-wrap items-end gap-3 py-3">
            <p className="min-w-40 flex-1 break-words">
              {user.name} {user.id === me.id && '(Anda)'}
              <span className="block text-sm text-muted">{user.username} · sejak {dateTime(user.created_at)}</span>
            </p>
            <div className="flex items-end gap-3">
              <Select
                label={`Peran ${user.username}`}
                value={user.role}
                disabled={action.busy || user.id === me.id}
                onChange={(event) => change(user, event.target.value as Role, user.active)}
              >
                {Object.entries(ROLES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
              </Select>
              <Button variant="quiet" disabled={action.busy || user.id === me.id} onClick={() => change(user, user.role, !user.active)}>
                {user.active ? 'Nonaktifkan' : 'Aktifkan'}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
