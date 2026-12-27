/** Semua aturan perpindahan status naskah. Tidak ada berkas lain yang mengubah kolom status. */
import { STATUS, type Action, type Status } from '../../../shared/api.ts'
import type { Database } from '../base/database.ts'
import { HttpError } from '../base/reply.ts'

export type Actor = 'author' | 'editor' | 'reviewer'

interface Rule {
  by: Actor
  from: readonly Status[]
  to: Status
  /** Tinjauan selesai yang dibutuhkan, dihitung dari semua versi. */
  reviews?: number
  /** Dipakai di pesan kesalahan: "Naskah berstatus Terbit tidak bisa ...". */
  verb: string
}

export const RULES: Record<Action, Rule> = {
  submit: { by: 'author', from: ['draft', 'revision'], to: 'submitted', verb: 'dikirim' },
  withdraw: { by: 'author', from: ['submitted', 'in_review', 'revision', 'accepted'], to: 'withdrawn', verb: 'ditarik' },
  assign: { by: 'editor', from: ['submitted', 'in_review'], to: 'in_review', verb: 'diberi peninjau' },
  cancel_review: { by: 'editor', from: ['in_review'], to: 'in_review', verb: 'dikurangi peninjaunya' },
  review: { by: 'reviewer', from: ['in_review'], to: 'in_review', verb: 'ditinjau' },
  decline: { by: 'reviewer', from: ['in_review'], to: 'in_review', verb: 'ditolak peninjaunya' },
  accept: { by: 'editor', from: ['submitted', 'in_review'], to: 'accepted', reviews: 2, verb: 'diterima' },
  revise: { by: 'editor', from: ['submitted', 'in_review'], to: 'revision', reviews: 1, verb: 'dimintakan revisi' },
  reject: { by: 'editor', from: ['submitted', 'in_review'], to: 'rejected', verb: 'ditolak' },
  publish: { by: 'editor', from: ['accepted'], to: 'published', verb: 'diterbitkan' },
}

export interface Situation {
  status: Status
  /** Jumlah tinjauan selesai dari semua versi. */
  reviews: number
  /** Alasan konflik kepentingan orang yang bertindak, atau null. */
  conflict: string | null
}

/** Status setelah tindakan itu. Melempar kesalahan bila tindakannya tidak diperbolehkan. */
export function next(action: Action, actor: Actor, { status, reviews, conflict }: Situation): Status {
  const rule = RULES[action]
  if (rule.by !== actor) throw new HttpError(403, 'Tindakan ini bukan bagian Anda.')
  if (actor !== 'author' && conflict) throw new HttpError(409, `Ada konflik kepentingan: ${conflict}.`)
  if (!rule.from.includes(status)) {
    throw new HttpError(409, `Naskah berstatus "${STATUS[status]}" tidak bisa ${rule.verb}.`)
  }
  if (reviews < (rule.reviews ?? 0)) {
    throw new HttpError(409, `Naskah baru bisa ${rule.verb} setelah ada ${rule.reviews} tinjauan selesai. Sekarang ada ${reviews}.`)
  }
  return rule.to
}

/** Tindakan yang bisa dilakukan sekarang, untuk menentukan tombol yang ditampilkan. */
export function allowed(actor: Actor, now: Situation): Action[] {
  return (Object.keys(RULES) as Action[]).filter((action) => {
    const { by, from, reviews = 0 } = RULES[action]
    return by === actor && from.includes(now.status) && now.reviews >= reviews && !(actor !== 'author' && now.conflict)
  })
}

/** Periksa aturannya, lalu simpan status barunya. Dipanggil di dalam transaksi bersama perubahan lain. */
export function move(db: Database, id: number, action: Action, actor: Actor, now: Situation): void {
  const to = next(action, actor, now)
  // Waktu perubahan terlihat oleh penulis, jadi hanya bergerak bila statusnya berganti. Kalau ikut bergerak saat
  // tinjauan masuk, penulis bisa menduga siapa peninjaunya dari jamnya.
  if (to !== now.status) db.run('UPDATE manuscripts SET status = ?, updated_at = ? WHERE id = ?', to, Date.now(), id)
  // Naskah yang sudah lewat tahap tinjauan tidak menunggu siapa pun lagi.
  if (to !== 'in_review') {
    db.run(
      `UPDATE reviews SET status = 'cancelled'
       WHERE status = 'waiting' AND version_id IN (SELECT id FROM versions WHERE manuscript_id = ?)`, id,
    )
  }
}
