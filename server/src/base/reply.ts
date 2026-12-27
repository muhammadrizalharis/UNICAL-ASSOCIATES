/** Bentuk jawaban yang bisa dikembalikan sebuah jalur. */

/** Kesalahan yang pesannya aman ditampilkan ke pengguna. */
export class HttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Jawaban selain JSON biasa. */
export class Reply {
  readonly status: number
  readonly body: string | Uint8Array
  readonly headers: Record<string, string>

  constructor(status: number, body: string | Uint8Array, headers: Record<string, string> = {}) {
    this.status = status
    this.body = body
    this.headers = headers
  }
}

export function json(value: unknown, status = 200, headers: Record<string, string> = {}): Reply {
  return new Reply(status, JSON.stringify(value), { 'Content-Type': 'application/json; charset=utf-8', ...headers })
}

/** `name` hanya boleh dibuat server, bukan diambil dari isian pengguna. */
export function download(name: string, type: string, body: string): Reply {
  return new Reply(200, body, { 'Content-Type': `${type}; charset=utf-8`, 'Content-Disposition': `attachment; filename="${name}"` })
}
