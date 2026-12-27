/** Alat bantu uji alur. ALAMAT, ADMIN, dan SANDI diisi oleh scripts/uji-alur.sh. */
import assert from 'node:assert/strict'
import type { TestContext } from 'node:test'
import { chromium, type Browser, type Page } from 'playwright-core'

function required(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} belum diisi. Jalankan lewat ./scripts/uji-alur.sh`)
  return value
}

export const ADDRESS = required('ALAMAT')
export const ADMIN = required('ADMIN')
export const ADMIN_PASSWORD = required('SANDI')
export const PASSWORD = 'kata-sandi-uji'

let browser: Promise<Browser> | undefined
const launch = () => (browser ??= chromium.launch({ executablePath: process.env.PERAMBAN }))
export const closeBrowser = async () => (await browser)?.close()

/** Buka jendela baru. Pengujian gagal bila ada kesalahan JavaScript atau pelanggaran CSP. */
export async function openPage(t: TestContext, width = 1280, height = 800): Promise<Page> {
  const context = await (await launch()).newContext({ viewport: { width, height }, locale: 'id-ID', permissions: ['clipboard-read', 'clipboard-write'] })
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) problems.push(message.text())
  })
  t.after(async () => {
    await context.close()
    assert.deepEqual(problems, [])
  })
  await page.goto(ADDRESS)
  return page
}

export async function signIn(page: Page, username: string, password: string): Promise<void> {
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi').fill(password)
  await page.getByRole('button', { name: 'Masuk', exact: true }).click()
}

export async function openMenu(page: Page, name: string): Promise<void> {
  const menu = page.getByRole('button', { name: 'Menu' })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('navigation', { name: 'Menu utama' }).getByRole('link', { name, exact: true }).click()
}

/** Isi formulir masuk di halaman /masuk. */
export async function enter(page: Page, username: string, password = PASSWORD): Promise<void> {
  await page.goto(`${ADDRESS}/masuk`)
  await signIn(page, username, password)
  await page.getByRole('heading', { name: 'Masuk' }).waitFor({ state: 'detached' })
}

/** Panggil API seperti tampilannya, tanpa peramban. Kuki sesinya disimpan di `cookie`. */
export class Session {
  cookie = ''

  async call(method: string, path: string, body?: unknown): Promise<any> {
    const response = await fetch(`${ADDRESS}/api${path}`, {
      method,
      headers: { Cookie: this.cookie, 'X-Requested-With': 'unical', 'Content-Type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    })
    const cookie = response.headers.getSetCookie()[0]
    if (cookie) this.cookie = cookie.split(';')[0]!
    const text = await response.text()
    if (!response.ok) throw new Error(`${method} ${path}: ${response.status} ${text}`)
    return text && JSON.parse(text)
  }

  static async open(username: string, password: string): Promise<Session> {
    const session = new Session()
    await session.call('POST', '/auth/login', { username, password })
    return session
  }
}

export const asAdmin = () => Session.open(ADMIN, ADMIN_PASSWORD)

/** Daftarkan orang baru, lalu minta admin mengatur perannya. */
export async function addPerson(username: string, name: string, role: string): Promise<Session> {
  const session = new Session()
  const { id } = await session.call('POST', '/auth/register', { username, name, password: PASSWORD })
  await (await asAdmin()).call('PUT', `/manage/users/${id}`, { role, active: true })
  return session
}
