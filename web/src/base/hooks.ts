import { useCallback, useEffect, useRef, useState } from 'react'

/** Buka halaman lain tanpa memuat ulang. Dengan `replace`, halaman sekarang tidak masuk riwayat. */
export function navigate(path: string, replace = false): void {
  history[replace ? 'replaceState' : 'pushState'](null, '', path)
  dispatchEvent(new PopStateEvent('popstate'))
  if (!replace) scrollTo(0, 0)
}

/** Tautan di dalam situs dibuka tanpa memuat ulang. Unduhan dan klik dengan Ctrl diserahkan ke peramban. */
function follow(event: MouseEvent): void {
  const link = event.target instanceof Element ? event.target.closest('a') : null
  const special = event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
  if (!link || special || link.target || link.hasAttribute('download')) return
  if (link.origin !== location.origin || link.pathname.startsWith('/api/') || link.hash) return
  event.preventDefault()
  navigate(link.pathname + link.search)
}

/** Alamat yang sedang dibuka: bagian jalurnya dan isi setelah tanda tanya. */
export function useRoute(): { path: string; parts: string[]; query: URLSearchParams } {
  const [address, setAddress] = useState(() => location.pathname + location.search)
  useEffect(() => {
    const update = () => setAddress(location.pathname + location.search)
    addEventListener('popstate', update)
    document.addEventListener('click', follow)
    return () => {
      removeEventListener('popstate', update)
      document.removeEventListener('click', follow)
    }
  }, [])
  const [path = '/', query] = address.split('?')
  return { path, parts: path.split('/').filter(Boolean), query: new URLSearchParams(query) }
}

export interface Loaded<T> {
  data: T | null
  error: string
  reload: () => Promise<void>
}

/** Ambil data saat `load` berubah. Jawaban yang datang terlambat dari permintaan lama diabaikan. */
export function useData<T>(load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<{ data: T | null; error: string }>({ data: null, error: '' })
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const turn = ++latest.current
    const next = await load().then(
      (data) => ({ data, error: '' }),
      (error: Error) => ({ data: null, error: error.message }),
    )
    if (turn === latest.current) setState(next)
  }, [load])

  useEffect(() => {
    void reload()
    return () => void latest.current++
  }, [reload])

  return { ...state, reload }
}

/** Jalankan tindakan sambil mencatat kesalahan dan mencegah klik ganda. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    setBusy(true)
    setError('')
    try {
      await action()
      return true
    } catch (reason) {
      setError((reason as Error).message)
      return false
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, error, run }
}
