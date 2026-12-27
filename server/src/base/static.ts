/** Berkas tampilan. Daftarnya dibaca sekali saat mulai, jadi alamat dari peramban tidak pernah menjadi jalur berkas. */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { extname, join, sep } from 'node:path'
import { HttpError, Reply } from './reply.ts'

const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}

export class Assets {
  readonly #files = new Map<string, Reply>()
  /** Isi index.html. Disajikan lewat halaman, bukan sebagai berkas. */
  readonly template: string

  constructor(folder: string) {
    const names = existsSync(folder) ? readdirSync(folder, { recursive: true, encoding: 'utf8' }) : []
    for (const name of names) {
      const type = TYPES[extname(name)]
      if (!type) continue
      const path = `/${name.split(sep).join('/')}`
      // Nama berkas di assets/ memuat sidik isinya, jadi aman disimpan lama oleh peramban.
      const cache = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache'
      this.#files.set(path, new Reply(200, readFileSync(join(folder, name)), { 'Content-Type': type, 'Cache-Control': cache }))
    }
    this.template = names.includes('index.html') ? readFileSync(join(folder, 'index.html'), 'utf8') : ''
  }

  serve(path: string): Reply {
    const file = this.#files.get(path)
    if (!file) throw new HttpError(404, 'Tidak ditemukan.')
    return file
  }
}
