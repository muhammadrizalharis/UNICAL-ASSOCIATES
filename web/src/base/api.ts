/** Permintaan ke server, serta jalur akun dan admin yang dipakai semua aplikasi dengan dasar ini. */
import type { AuditEntry, Role, User } from '../../../shared/base.ts'

export const PRODUCT = 'unical'
export const SITE = 'UNICAL ASSOCIATES'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function send(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'X-Requested-With': PRODUCT, 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  }).catch(() => {
    throw new ApiError('Tidak bisa terhubung ke server.', 0)
  })
  if (response.ok) return response
  const { detail } = (await response.json().catch(() => ({}))) as { detail?: string }
  throw new ApiError(detail ?? 'Server tidak merespons. Coba lagi.', response.status)
}

export async function request<T>(path: string, method?: string, body?: unknown): Promise<T> {
  const response = await send(path, method, body)
  return response.status === 204 ? (undefined as T) : ((await response.json()) as T)
}

export const baseApi = {
  config: () => request<{ allow_registration: boolean }>('/auth/config'),
  me: () => request<User>('/auth/me'),
  login: (username: string, password: string) => request<User>('/auth/login', 'POST', { username, password }),
  register: (username: string, name: string, password: string) =>
    request<User>('/auth/register', 'POST', { username, name, password }),
  logout: () => request('/auth/logout', 'POST'),
  logoutOthers: () => request<{ closed: number }>('/auth/logout-others', 'POST'),
  changePassword: (old: string, next: string) => request('/auth/password', 'POST', { old, new: next }),
  removeAccount: (password: string) => request('/auth/remove', 'POST', { password }),
  users: () => request<User[]>('/manage/users'),
  updateUser: (id: number, role: Role, active: boolean) => request<User>(`/manage/users/${id}`, 'PUT', { role, active }),
  audit: () => request<AuditEntry[]>('/manage/audit'),
}
