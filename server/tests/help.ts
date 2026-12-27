/** Alat bantu pengujian: aplikasi sungguhan di port acak dengan basis data di memori. */
import { request, type IncomingHttpHeaders, type RequestOptions } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { TestContext } from 'node:test'
import type { AuthorManuscript, Draft, EditorManuscript, ReviewAnswer } from '../../shared/api.ts'
import type { User } from '../../shared/base.ts'
import { build, type App } from '../src/app.ts'
import { createUser, updateUser } from '../src/base/accounts.ts'
import { loadSettings, type Settings } from '../src/settings.ts'

export const PASSWORD = 'kata-sandi-uji'

export interface Answer<T = any> {
  status: number
  headers: IncomingHttpHeaders
  body: T
}

/** Permintaan mentah, supaya header seperti Host bisa dipalsukan. */
export function send(port: number, options: RequestOptions, body?: string | Buffer): Promise<Answer<string>> {
  return new Promise((resolve, reject) => {
    const outgoing = request({ host: '127.0.0.1', port, ...options }, (incoming) => {
      let text = ''
      incoming.setEncoding('utf8').on('data', (chunk) => (text += chunk))
      incoming.on('end', () => resolve({ status: incoming.statusCode!, headers: incoming.headers, body: text }))
      incoming.on('error', reject)
    })
    outgoing.on('error', reject)
    outgoing.end(body)
  })
}

export class Client {
  readonly port: number
  cookie = ''

  constructor(port: number) {
    this.port = port
  }

  async call<T = any>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Answer<T>> {
    const content = method === 'GET' ? '' : JSON.stringify(body ?? {})
    const answer = await send(this.port, {
      method,
      path: `/api${path}`,
      headers: {
        Cookie: this.cookie,
        'X-Requested-With': 'unical',
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(content),
        ...headers,
      },
    }, content)
    const cookie = answer.headers['set-cookie']?.[0]
    if (cookie) this.cookie = cookie.split(';')[0]!
    const isJson = String(answer.headers['content-type']).startsWith('application/json')
    return { ...answer, body: isJson ? JSON.parse(answer.body) : answer.body }
  }

  get = <T = any>(path: string) => this.call<T>('GET', path)
  post = <T = any>(path: string, body?: unknown) => this.call<T>('POST', path, body)
  put = <T = any>(path: string, body: unknown) => this.call<T>('PUT', path, body)
  remove = <T = any>(path: string) => this.call<T>('DELETE', path)
}

export type SignedIn = Client & { user: User }

export interface TestApp extends App {
  port: number
  guest(): Client
  /** Buat akun langsung di basis data, lalu masuk. */
  signIn(username: string, role?: User['role'], name?: string): Promise<SignedIn>
}

export async function start(t: TestContext, changes: Partial<Settings> = {}): Promise<TestApp> {
  const app = build({ ...loadSettings({}), databasePath: ':memory:', ...changes })
  await new Promise<void>((resolve) => app.server.listen(0, '127.0.0.1', resolve))
  const { port } = app.server.address() as AddressInfo
  t.after(() => {
    app.close()
    app.server.closeAllConnections()
  })
  return {
    ...app,
    port,
    guest: () => new Client(port),
    async signIn(username, role = 'user', name = `Uji ${username}`) {
      const created = await createUser(app.db, username, name, PASSWORD)
      const user = updateUser(app.db, created.id, role, true)
      const client = new Client(port)
      const answer = await client.post('/auth/login', { username, password: PASSWORD })
      if (answer.status !== 200) throw new Error(`Gagal masuk: ${answer.status}`)
      return Object.assign(client, { user })
    },
  }
}

/** Jurnal dengan satu nomor terbitan, dibuat langsung di basis data. */
export function addJournalTo({ db }: App, code = 'juk', name = 'Jurnal Uji Karangan') {
  const journal = db.insert(
    "INSERT INTO journals (code, name, abbreviation, issn, scope) VALUES (?, ?, 'J. Uji Karang.', NULL, 'Jurnal untuk pengujian.')", code, name,
  )
  const issue = db.insert("INSERT INTO issues (journal_id, volume, number, year, title) VALUES (?, 3, 1, 2025, '')", journal)
  return { journal, issue }
}

const WORDS = 'Kebun kecil di atap sekolah disiram menurut kelembapan tanah agar air tidak terbuang saat hujan turun'

export function draftOf(journal: number, changes: Partial<Draft> = {}): Draft {
  return {
    journal_id: journal,
    title: 'Penyiraman kebun atap menurut kelembapan tanah',
    abstract: `${WORDS}. ${WORDS}. ${WORDS}.`,
    keywords: ['kebun atap', 'kelembapan', 'hemat air'],
    body: `## Pendahuluan\n\n${Array(7).fill(`${WORDS}.`).join(' ')}\n\n## Daftar Pustaka\n\n- Contoh (2020).`,
    reply: '',
    authors: [{ name: 'Rimba Kertasari', affiliation: 'Universitas Contoh', orcid: '0000-0000-0000-1012' }],
    ...changes,
  }
}

export const ANSWER: ReviewAnswer = {
  recommendation: 'accept', originality: 4, method: 3, clarity: 5,
  comments: 'Jelaskan cara memilih kedalaman sensor pada tanah yang berpasir.', private_comments: 'Rahasia untuk editor saja.',
}

export const LETTER = 'Terima kasih. Mohon perhatikan catatan para peninjau di bawah ini.'

/** Orang dan naskah untuk menguji alur: satu penulis, satu editor, dan dua peninjau. */
export async function workshop(t: TestContext) {
  const app = await start(t)
  const { journal, issue } = addJournalTo(app)
  const author = await app.signIn('rimba', 'user', 'Rimba Kertasari')
  const editor = await app.signIn('lintang', 'editor', 'Lintang Aksarani')
  const reviewers = [await app.signIn('kirana', 'reviewer', 'Kirana Penaloka'), await app.signIn('bayu', 'reviewer', 'Bayu Tintamas')] as const

  async function submit(changes: Partial<Draft> = {}, by: Client = author): Promise<number> {
    const { body, status } = await by.post<AuthorManuscript>('/manuscripts', draftOf(journal, changes))
    const answer = await by.post(`/manuscripts/${body.id}/submit`)
    if (status !== 201 || answer.status !== 200) throw new Error(JSON.stringify(answer.body))
    return body.id
  }

  /** Tugaskan peninjau, dan kembalikan nomor tugasnya. */
  async function assign(id: number, reviewer: SignedIn, by: Client = editor): Promise<number> {
    const { body, status } = await by.post<EditorManuscript>(`/editor/manuscripts/${id}/reviews`, { reviewer_id: reviewer.user.id, days: 14 })
    if (status !== 200) throw new Error(JSON.stringify(body))
    return body.assignments.at(-1)!.id
  }

  async function review(id: number, reviewer: SignedIn, changes: Partial<ReviewAnswer> = {}): Promise<number> {
    const task = await assign(id, reviewer)
    const answer = await reviewer.post(`/reviews/${task}`, { ...ANSWER, ...changes })
    if (answer.status !== 204) throw new Error(JSON.stringify(answer.body))
    return task
  }

  const decide = (id: number, decision: string, letter = LETTER) => editor.post(`/editor/manuscripts/${id}/decision`, { decision, letter })

  return { app, journal, issue, author, editor, reviewers, submit, assign, review, decide }
}
