/** Skrip cadangkan dan pulihkan, dijalankan terhadap container yang sama dengan uji alur. */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { asAdmin, Session } from './bantu.ts'

test('mencadangkan saat berjalan, lalu memulihkan', async (t) => {
  const folder = mkdtempSync(resolve('node_modules/.uji-'))
  t.after(() => rmSync(folder, { recursive: true }))
  const run = (script: string, args: string[], input = '') =>
    spawnSync(`./scripts/${script}.sh`, args, { env: { ...process.env, FOLDER_CADANGAN: folder }, input, encoding: 'utf8' })
  const names = async () => (await new Session().call('GET', '/journals')).map(({ code }: { code: string }) => code)
  const add = async (code: string) =>
    (await asAdmin()).call('POST', '/manage/journals', { code, name: `Jurnal ${code}`, abbreviation: code, issn: null, scope: 'Jurnal untuk uji cadangan.' })

  await add('sebelum')
  const saved = run('cadangkan', [])
  assert.equal(saved.status, 0, saved.stderr)
  const copy = join(folder, readdirSync(folder)[0]!)
  assert.equal(run('cadangkan', []).status, 0)
  assert.equal(readdirSync(folder).length, 2, 'cadangan kedua tidak menimpa yang pertama')
  await add('sesudah')
  assert.ok((await names()).includes('sesudah'))

  assert.equal(run('pulihkan', [copy], 'tidak\n').status, 1)
  assert.ok((await names()).includes('sesudah'), 'jawaban "tidak" membatalkan pemulihan')

  const broken = join(folder, 'rusak.db')
  writeFileSync(broken, 'bukan basis data')
  assert.notEqual(run('pulihkan', [broken], 'ya\n').status, 0)

  const wait = async () => {
    for (let i = 0; i < 50; i++) {
      try {
        return await names()
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 200))
      }
    }
    throw new Error('Aplikasi tidak menyala lagi.')
  }
  assert.ok((await wait()).includes('sesudah'), 'cadangan rusak tidak mengganti data')
  const restored = run('pulihkan', [copy], 'ya\n')
  assert.equal(restored.status, 0, restored.stderr)
  const after = await wait()
  assert.deepEqual([after.includes('sebelum'), after.includes('sesudah')], [true, false])
})
