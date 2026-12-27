/** Jalur API alur naskah: penulis, peninjau, dan editor. Hak tiap orang diperiksa di berkas perannya masing-masing. */
import { DECISIONS, type DecisionKind, type Profile } from '../../../shared/api.ts'
import { isOrcid, tidyOrcid } from '../../../shared/identifiers.ts'
import { record } from '../base/audit.ts'
import type { Database } from '../base/database.ts'
import { choice, group, integer, items, prose, text, type Field } from '../base/fields.ts'
import { route, type Route } from '../base/http.ts'
import { HttpError, json } from '../base/reply.ts'
import { addIssue } from '../catalog/journals.ts'
import * as author from './author.ts'
import * as editor from './editor.ts'
import { publish } from './publish.ts'
import * as reviewer from './reviewer.ts'
import { handler } from './store.ts'

/** Dirapikan, tetapi angka periksanya belum diuji: konsep boleh disimpan dulu walau masih salah. */
function orcid(): Field<string | null> {
  const field = text('ORCID', { min: 0, max: 40 })
  return { shape: 'teks ORCID atau null', required: true, parse: (value) => (value === null ? null : tidyOrcid(field.parse(value)) || null) }
}

const affiliation = text('Lembaga', { min: 0, max: 120 })
const id = (label: string) => integer(label, 1, 1_000_000_000)
const score = (label: string) => integer(label, 1, 5)
const decision = (label: string) => choice(label, Object.keys(DECISIONS) as DecisionKind[])

const DRAFT = {
  journal_id: id('Jurnal'),
  title: text('Judul', { max: 250 }),
  abstract: prose('Abstrak', { min: 0, max: 4000 }),
  keywords: items('Kata kunci', text('Kata kunci', { max: 40 }), 0, 8),
  body: prose('Isi naskah', { min: 0, max: 60_000 }),
  authors: items('Penulis', group({ name: text('Nama penulis', { min: 0, max: 80 }), affiliation, orcid: orcid() }), 0, 20),
  reply: prose('Tanggapan', { min: 0, max: 8000 }),
}

function profileRoutes(db: Database): Route[] {
  return [
    route({
      method: 'GET',
      path: '/api/profile',
      access: 'user',
      summary: 'Lembaga dan ORCID akun ini.',
      handle({ user }): Profile {
        const { affiliation, orcid } = handler(db, user.id)
        return { affiliation, orcid }
      },
    }),
    route({
      method: 'PUT',
      path: '/api/profile',
      access: 'user',
      summary: 'Simpan lembaga dan ORCID. Dipakai untuk memeriksa konflik kepentingan.',
      body: { affiliation, orcid: orcid() },
      handle({ user, body }) {
        if (body.orcid && !isOrcid(body.orcid)) throw new HttpError(422, 'ORCID salah: angka periksanya tidak cocok.')
        db.run(
          `INSERT INTO profiles (user_id, affiliation, orcid) VALUES (?, ?, ?)
           ON CONFLICT (user_id) DO UPDATE SET affiliation = excluded.affiliation, orcid = excluded.orcid`,
          user.id, body.affiliation, body.orcid,
        )
        return body
      },
    }),
  ]
}

function authorRoutes(db: Database): Route[] {
  return [
    route({
      method: 'GET',
      path: '/api/manuscripts',
      access: 'user',
      summary: 'Naskah sendiri.',
      handle: ({ user }) => author.ownManuscripts(db, user.id),
    }),
    route({
      method: 'POST',
      path: '/api/manuscripts',
      access: 'user',
      summary: 'Buat konsep naskah.',
      body: DRAFT,
      handle: ({ user, body }) => json(author.authorView(db, user.id, author.createDraft(db, user.id, body)), 201),
    }),
    route({
      method: 'GET',
      path: '/api/manuscripts/:id',
      access: 'user',
      summary: 'Naskah sendiri beserta versi, keputusan, dan catatan peninjau tanpa nama.',
      handle: ({ user, params }) => author.authorView(db, user.id, params.id),
    }),
    route({
      method: 'PUT',
      path: '/api/manuscripts/:id',
      access: 'user',
      summary: 'Simpan konsep atau revisi yang belum dikirim.',
      body: DRAFT,
      handle({ user, params, body }) {
        author.saveDraft(db, user.id, params.id, body)
        return author.authorView(db, user.id, params.id)
      },
    }),
    route({
      method: 'DELETE',
      path: '/api/manuscripts/:id',
      access: 'user',
      summary: 'Hapus konsep yang belum pernah dikirim.',
      handle: ({ user, params }) => author.deleteDraft(db, user.id, params.id),
    }),
    route({
      method: 'GET',
      path: '/api/manuscripts/:id/check',
      access: 'user',
      summary: 'Periksa kelengkapan, ORCID, judul ganda, dan identitas yang tertulis di naskah.',
      handle: ({ user, params }) => author.checkDraft(db, user.id, params.id),
    }),
    route({
      method: 'POST',
      path: '/api/manuscripts/:id/submit',
      access: 'user',
      summary: 'Kirim naskah atau revisinya ke editor.',
      handle({ user, params }) {
        const version = author.submit(db, user.id, params.id)
        record(db, user.username, 'kirim naskah', `#${params.id} versi ${version}`)
        return author.authorView(db, user.id, params.id)
      },
    }),
    route({
      method: 'POST',
      path: '/api/manuscripts/:id/withdraw',
      access: 'user',
      summary: 'Tarik naskah yang belum terbit.',
      handle({ user, params }) {
        author.withdraw(db, user.id, params.id)
        record(db, user.username, 'tarik naskah', `#${params.id}`)
        return author.authorView(db, user.id, params.id)
      },
    }),
  ]
}

/** Tidak ada yang dicatat ke audit di sini: admin yang juga penulis bisa mengenali peninjaunya dari sana. */
function reviewerRoutes(db: Database): Route[] {
  return [
    route({
      method: 'GET',
      path: '/api/reviews',
      access: 'reviewer',
      summary: 'Tugas tinjauan sendiri.',
      handle: ({ user }) => reviewer.ownTasks(db, user.id),
    }),
    route({
      method: 'GET',
      path: '/api/reviews/:id',
      access: 'reviewer',
      summary: 'Naskah yang ditinjau, tanpa identitas penulisnya.',
      handle: ({ user, params }) => reviewer.reviewPaper(db, user.id, params.id),
    }),
    route({
      method: 'POST',
      path: '/api/reviews/:id',
      access: 'reviewer',
      summary: 'Kirim hasil tinjauan. Tidak bisa diubah sesudahnya.',
      body: {
        recommendation: decision('Rekomendasi'),
        originality: score('Nilai kebaruan'),
        method: score('Nilai metode'),
        clarity: score('Nilai kejelasan'),
        comments: prose('Catatan untuk penulis', { min: 20, max: 8000 }),
        private_comments: prose('Catatan untuk editor', { min: 0, max: 4000 }),
      },
      handle: ({ user, params, body }) => reviewer.sendReview(db, user.id, params.id, body),
    }),
    route({
      method: 'POST',
      path: '/api/reviews/:id/decline',
      access: 'reviewer',
      summary: 'Tolak tugas tinjauan. Naskahnya tidak bisa dibuka lagi.',
      body: { reason: text('Alasan', { max: 300 }) },
      handle: ({ user, params, body }) => reviewer.declineReview(db, user.id, params.id, body.reason),
    }),
  ]
}

function editorRoutes(db: Database): Route[] {
  return [
    route({
      method: 'GET',
      path: '/api/editor/manuscripts',
      access: 'editor',
      summary: 'Semua naskah yang boleh ditangani, dari yang paling lama menunggu.',
      handle: ({ user }) => editor.editorQueue(db, user.id),
    }),
    route({
      method: 'GET',
      path: '/api/editor/manuscripts/:id',
      access: 'editor',
      summary: 'Satu naskah beserta penulis, peninjau, dan riwayatnya.',
      handle: ({ user, params }) => editor.editorView(db, user.id, params.id),
    }),
    route({
      method: 'GET',
      path: '/api/editor/manuscripts/:id/reviewers',
      access: 'editor',
      summary: 'Calon peninjau, dengan beban kerja dan konflik kepentingannya.',
      handle: ({ user, params }) => editor.candidates(db, user.id, params.id),
    }),
    route({
      method: 'POST',
      path: '/api/editor/manuscripts/:id/reviews',
      access: 'editor',
      summary: 'Tugaskan peninjau untuk versi terbaru.',
      body: { reviewer_id: id('Peninjau'), days: integer('Batas waktu', 1, 90) },
      handle({ user, params, body }) {
        editor.assign(db, user.id, params.id, body.reviewer_id, body.days)
        // Nama peninjaunya sengaja tidak dicatat, lihat reviewerRoutes.
        record(db, user.username, 'tugaskan peninjau', `naskah #${params.id}`)
        return editor.editorView(db, user.id, params.id)
      },
    }),
    route({
      method: 'DELETE',
      path: '/api/editor/reviews/:id',
      access: 'editor',
      summary: 'Batalkan tugas tinjauan yang masih menunggu.',
      handle({ user, params }) {
        const manuscript = editor.cancelReview(db, user.id, params.id)
        record(db, user.username, 'batalkan peninjau', `naskah #${manuscript}`)
        return editor.editorView(db, user.id, manuscript)
      },
    }),
    route({
      method: 'POST',
      path: '/api/editor/manuscripts/:id/decision',
      access: 'editor',
      summary: 'Putuskan naskah: terima, minta revisi, atau tolak.',
      body: { decision: decision('Keputusan'), letter: prose('Surat keputusan', { min: 20, max: 8000 }) },
      handle({ user, params, body }) {
        editor.decide(db, user.id, params.id, body.decision, body.letter)
        record(db, user.username, 'putuskan naskah', `#${params.id}: ${DECISIONS[body.decision].toLowerCase()}`)
        return editor.editorView(db, user.id, params.id)
      },
    }),
    route({
      method: 'POST',
      path: '/api/editor/manuscripts/:id/publish',
      access: 'editor',
      summary: 'Terbitkan naskah yang diterima ke sebuah nomor.',
      body: { issue_id: id('Nomor terbitan'), first_page: integer('Halaman awal', 1, 100_000), last_page: integer('Halaman akhir', 1, 100_000) },
      handle({ user, params, body }) {
        const article = publish(db, user.id, params.id, body)
        record(db, user.username, 'terbitkan naskah', `#${params.id} menjadi artikel ${article}`)
        return { article_id: article }
      },
    }),
    route({
      method: 'POST',
      path: '/api/editor/issues',
      access: 'editor',
      summary: 'Buka nomor terbitan baru.',
      body: {
        journal_id: id('Jurnal'), volume: integer('Volume', 1, 1000), number: integer('Nomor', 1, 100),
        year: integer('Tahun', 1900, 2100), title: text('Tema', { min: 0, max: 120 }),
      },
      handle({ user, body }) {
        const issue = addIssue(db, body)
        record(db, user.username, 'buka nomor terbitan', `jurnal ${body.journal_id}, vol. ${body.volume} no. ${body.number}`)
        return json(issue, 201)
      },
    }),
  ]
}

export const manuscriptRoutes = (db: Database): Route[] =>
  [...profileRoutes(db), ...authorRoutes(db), ...reviewerRoutes(db), ...editorRoutes(db)]
