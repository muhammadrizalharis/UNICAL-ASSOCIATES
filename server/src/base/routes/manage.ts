/** Pengelolaan pengguna dan catatan audit. Khusus admin. */
import { ROLES, type Role } from '../../../../shared/base.ts'
import { findUser, listUsers, updateUser } from '../accounts.ts'
import { recent, record } from '../audit.ts'
import type { Database } from '../database.ts'
import { choice, integer, optional, toggle } from '../fields.ts'
import { route, type Route } from '../http.ts'
import { HttpError } from '../reply.ts'

export function manageRoutes(db: Database): Route[] {
  return [
    route({
      method: 'GET',
      path: '/api/manage/users',
      access: 'admin',
      summary: 'Semua akun.',
      handle: () => listUsers(db),
    }),
    route({
      method: 'PUT',
      path: '/api/manage/users/:id',
      access: 'admin',
      summary: 'Ubah peran atau aktifkan akun. Akun yang dinonaktifkan langsung keluar.',
      body: { role: choice('Peran', Object.keys(ROLES) as Role[]), active: toggle('Aktif') },
      handle({ params, body, user: admin }) {
        const user = findUser(db, params.id)
        if (!user) throw new HttpError(404, 'Pengguna tidak ditemukan.')
        const changed = updateUser(db, user.id, body.role, body.active)
        record(db, admin.username, 'ubah pengguna', `${user.username}: ${body.role}, ${body.active ? 'aktif' : 'nonaktif'}`)
        return changed
      },
    }),
    route({
      method: 'GET',
      path: '/api/manage/audit',
      access: 'admin',
      summary: 'Catatan audit terbaru.',
      query: { limit: optional(integer('Batas', 1, 500)) },
      handle: ({ query }) => recent(db, query.limit ?? 100),
    }),
  ]
}
