/** Peladen HTTP kecil di atas node:http: jalur API, pemeriksaan hak, dan isian. */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { ROLES, type Role, type User } from '../../../shared/base.ts'
import { sessionUser } from './accounts.ts'
import type { Database } from './database.ts'
import { FieldError, parseFields, type Fields, type Values } from './fields.ts'
import { checkRequest, clientAddress, discardBody, readCookie, readJson, SECURITY_HEADERS } from './guard.ts'
import { HttpError, json, Reply } from './reply.ts'
import type { BaseSettings } from './settings.ts'
import type { Assets } from './static.ts'

/** `user` berarti siapa pun yang sudah masuk. Selain itu, perannya harus sama persis. */
export type Access = 'public' | Role

type ParamNames<Path extends string> = Path extends `${string}:${infer Rest}`
  ? Rest extends `${infer Name}/${infer Next}` ? Name | ParamNames<`/${Next}`> : Rest
  : never

export interface Context<Path extends string, A extends Access, Q extends Fields, B extends Fields> {
  /** Bagian jalur seperti `:id`. Selalu bilangan bulat positif. */
  params: Record<ParamNames<Path>, number>
  query: Values<Q>
  body: Values<B>
  user: A extends 'public' ? null : User
  token: string
  address: string
}

interface Definition<Path extends string, A extends Access, Q extends Fields, B extends Fields> {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  path: Path
  /** `public` berarti bisa dibuka tanpa masuk. */
  access: A
  summary: string
  query?: Q
  body?: B
  handle(context: Context<Path, A, Q, B>): unknown
}

export type Route = Omit<Definition<string, Access, Fields, Fields>, 'handle'> & {
  handle(context: unknown): unknown
}

export function route<Path extends string, A extends Access, Q extends Fields = {}, B extends Fields = {}>(
  definition: Definition<Path, A, Q, B>,
): Route {
  return definition as unknown as Route
}

/** Cocokkan jalur seperti `/api/issues/:id`. Hasilnya null bila tidak cocok. */
export function matchPath(pattern: string, path: string): Record<string, number> | null {
  const wanted = pattern.split('/')
  const given = path.split('/')
  if (wanted.length !== given.length) return null
  const params: Record<string, number> = {}
  for (const [i, part] of wanted.entries()) {
    const value = given[i]!
    if (!part.startsWith(':')) {
      if (part !== value) return null
    } else if (/^[1-9]\d{0,14}$/.test(value)) params[part.slice(1)] = Number(value)
    else return null
  }
  return params
}

export interface AppParts {
  settings: BaseSettings
  db: Database
  routes: Route[]
  assets: Assets
  /** Halaman yang kepalanya disusun server. Hasilnya null bila alamatnya bukan halaman. */
  page: (path: string) => Reply | null
}

export function createApp({ settings, db, routes, assets, page }: AppParts): Server {
  async function callRoute(request: IncomingMessage, url: URL): Promise<Reply> {
    const matches = routes.flatMap((candidate) => {
      const params = matchPath(candidate.path, url.pathname)
      return params ? [{ candidate, params }] : []
    })
    const match = matches.find(({ candidate }) => candidate.method === request.method)
    if (!match) {
      if (matches.length) throw new HttpError(405, 'Metode ini tidak dilayani.')
      throw new HttpError(404, 'Tidak ditemukan.')
    }
    const { candidate, params } = match
    const token = readCookie(request, settings.cookie)
    const user = candidate.access === 'public' ? null : sessionUser(db, token)
    if (candidate.access !== 'public') {
      if (!user) throw new HttpError(401, 'Silakan masuk dulu.')
      if (candidate.access !== 'user' && candidate.access !== user.role) {
        throw new HttpError(403, `Bagian ini khusus ${ROLES[candidate.access].toLowerCase()}.`)
      }
    }
    const query = parseFields(candidate.query ?? {}, Object.fromEntries(url.searchParams))
    const body = parseFields(candidate.body ?? {}, request.method === 'GET' ? {} : await readJson(request))
    const address = clientAddress(request, settings.trustedProxies)
    const result = await candidate.handle({ params, query, body, user, token, address })
    if (result instanceof Reply) return result
    return result === undefined ? new Reply(204, '') : json(result)
  }

  async function answer(request: IncomingMessage, signal: AbortSignal): Promise<Reply> {
    try {
      const url = checkRequest(request, settings)
      if (url.pathname.startsWith('/api/')) return await callRoute(request, url)
      if (request.method !== 'GET' && request.method !== 'HEAD') throw new HttpError(405, 'Metode ini tidak dilayani.')
      return page(url.pathname) ?? assets.serve(url.pathname)
    } catch (error) {
      if (error instanceof HttpError) return json({ detail: error.message }, error.status)
      if (error instanceof FieldError) return json({ detail: error.message }, 422)
      // Peramban yang pergi di tengah permintaan bukan kesalahan server.
      if (!signal.aborted) console.error(error)
      return json({ detail: 'Terjadi kesalahan di server.' }, 500)
    }
  }

  async function send(request: IncomingMessage, response: ServerResponse, reply: Reply): Promise<void> {
    const headers: Record<string, string> = { ...SECURITY_HEADERS, 'Cache-Control': 'no-store', ...reply.headers }
    if (!request.complete) await discardBody(request)
    // Masih ada sisanya: sambungan ini tidak bisa dipakai untuk permintaan berikutnya.
    if (!request.complete) headers.Connection = 'close'
    response.writeHead(reply.status, headers)
    response.end(request.method === 'HEAD' ? undefined : reply.body)
  }

  const server = createServer({ requestTimeout: 30_000, headersTimeout: 15_000 }, (request, response) => {
    const connection = new AbortController()
    response.once('close', () => connection.abort())
    answer(request, connection.signal)
      .then((reply) => send(request, response, reply))
      .catch((error: unknown) => {
        if (!connection.signal.aborted) console.error(error)
        response.destroy()
      })
  })
  // Sambungan yang diam selama satu menit diputus, termasuk yang tidak pernah membaca jawabannya.
  server.setTimeout(60_000)
  return server
}
