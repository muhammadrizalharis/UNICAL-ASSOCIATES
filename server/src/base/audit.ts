import type { AuditEntry } from '../../../shared/base.ts'
import type { Database } from './database.ts'

/** Catat tindakan penting. Tidak ada API untuk mengubah atau menghapusnya. */
export function record(db: Database, actor: string, action: string, detail = ''): void {
  db.run('INSERT INTO audit (at, actor, action, detail) VALUES (?, ?, ?, ?)', Date.now(), actor, action, detail.slice(0, 200))
}

export function recent(db: Database, limit: number): AuditEntry[] {
  return db.all('SELECT id, at, actor, action, detail FROM audit ORDER BY id DESC LIMIT ?', limit)
}
