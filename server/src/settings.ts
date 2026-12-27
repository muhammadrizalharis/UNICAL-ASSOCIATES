/** Pengaturan aplikasi. Penjelasan tiap variabel ada di docs/PENGATURAN.md. */
import { address, baseSettings, type BaseSettings, type Env } from './base/settings.ts'

export interface Settings extends BaseSettings {
  /** Alamat umum situs ini, untuk tautan di sitasi dan metadata. null berarti tautannya tidak ditulis. */
  publicUrl: string | null
}

export function loadSettings(env: Env = process.env): Settings {
  return { ...baseSettings('unical', env), publicUrl: address(env, 'PUBLIC_URL') }
}
