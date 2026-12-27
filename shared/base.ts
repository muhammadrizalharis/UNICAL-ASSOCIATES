/** Bentuk data dasar yang dikirim server dan dipakai tampilan. */
export const ROLES = { user: 'Penulis', reviewer: 'Peninjau', editor: 'Editor', admin: 'Admin' } as const
export type Role = keyof typeof ROLES

export interface User {
  id: number
  username: string
  name: string
  role: Role
  active: boolean
  created_at: number
}

export interface AuditEntry {
  id: number
  at: number
  actor: string
  action: string
  detail: string
}
