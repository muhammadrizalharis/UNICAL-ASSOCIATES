/** Pengelolaan jurnal. Khusus admin. */
import { isIssn } from '../../../shared/identifiers.ts'
import { record } from '../base/audit.ts'
import type { Database } from '../base/database.ts'
import { nullable, prose, text } from '../base/fields.ts'
import { route, type Route } from '../base/http.ts'
import { HttpError, json } from '../base/reply.ts'
import { addJournal, removeJournal, updateJournal } from './journals.ts'

const FIELDS = {
  name: text('Nama jurnal', { min: 5, max: 120 }),
  abbreviation: text('Singkatan', { min: 2, max: 60 }),
  issn: nullable(text('ISSN', { max: 9 })),
  scope: prose('Cakupan', { min: 10, max: 1000 }),
}

const code = text('Kode', { min: 2, max: 12, pattern: /^[a-z][a-z0-9]*$/, rule: 'Kode harus 2–12 huruf kecil atau angka, diawali huruf.' })

function requireIssn(issn: string | null): void {
  if (issn && !isIssn(issn)) throw new HttpError(422, 'ISSN salah. Bentuknya 1234-5678 dan angka terakhirnya harus cocok.')
}

export function journalRoutes(db: Database): Route[] {
  return [
    route({
      method: 'POST',
      path: '/api/manage/journals',
      access: 'admin',
      summary: 'Tambah jurnal. Kodenya dipakai di ID lokal artikel dan tidak bisa diganti.',
      body: { code, ...FIELDS },
      handle({ user, body: { code, ...input } }) {
        requireIssn(input.issn)
        const journal = addJournal(db, code, input)
        record(db, user.username, 'tambah jurnal', journal.name)
        return json(journal, 201)
      },
    }),
    route({
      method: 'PUT',
      path: '/api/manage/journals/:id',
      access: 'admin',
      summary: 'Ubah data jurnal.',
      body: FIELDS,
      handle({ user, params, body }) {
        requireIssn(body.issn)
        const journal = updateJournal(db, params.id, body)
        record(db, user.username, 'ubah jurnal', journal.name)
        return journal
      },
    }),
    route({
      method: 'DELETE',
      path: '/api/manage/journals/:id',
      access: 'admin',
      summary: 'Hapus jurnal yang masih kosong.',
      handle({ user, params }) {
        record(db, user.username, 'hapus jurnal', removeJournal(db, params.id).name)
      },
    }),
  ]
}
