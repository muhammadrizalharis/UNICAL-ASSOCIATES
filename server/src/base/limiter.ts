/** Membatasi jumlah kejadian per kunci dalam rentang waktu tertentu. Hitungannya hanya di memori. */
export class Limiter {
  readonly #events = new Map<string, number[]>()
  readonly #limit: number
  readonly #window: number
  readonly #maxKeys: number

  constructor(limit: number, minutes: number, maxKeys = 10_000) {
    this.#limit = limit
    this.#window = minutes * 60_000
    this.#maxKeys = maxKeys
  }

  #recent(key: string): number[] {
    const oldest = performance.now() - this.#window
    const events = (this.#events.get(key) ?? []).filter((at) => at > oldest)
    if (events.length) this.#events.set(key, events)
    else this.#events.delete(key)
    return events
  }

  /**
   * Catat satu kejadian. Hasilnya false bila jatahnya sudah habis.
   * Dicatat sebelum pekerjaannya selesai, supaya banyak permintaan serentak tidak lolos bersama-sama.
   */
  take(key: string): boolean {
    const events = this.#recent(key)
    if (events.length >= this.#limit) return false
    if (!events.length && this.#events.size >= this.#maxKeys) this.#makeRoom()
    this.#events.set(key, [...events, performance.now()])
    return true
  }

  #makeRoom(): void {
    for (const key of [...this.#events.keys()]) this.#recent(key)
    for (const key of this.#events.keys()) {
      if (this.#events.size < this.#maxKeys) break
      this.#events.delete(key)
    }
  }

  /** Batalkan satu catatan, misalnya karena percobaannya ternyata berhasil. */
  refund(key: string): void {
    const events = this.#recent(key).slice(0, -1)
    if (events.length) this.#events.set(key, events)
    else this.#events.delete(key)
  }

  reset(key: string): void {
    this.#events.delete(key)
  }
}
