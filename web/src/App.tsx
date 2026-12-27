import { useEffect, useState } from 'react'
import type { User } from '../../shared/base.ts'
import { Account } from './base/Account.tsx'
import { ApiError, baseApi } from './base/api.ts'
import { navigate, useRoute } from './base/hooks.ts'
import { Login } from './base/Login.tsx'
import { Shell, type Page } from './base/Shell.tsx'
import { Notice } from './base/ui.tsx'
import { ArticlePage } from './catalog/ArticlePage.tsx'
import { Home } from './catalog/Home.tsx'
import { IssuePage, JournalPage, Journals, Missing } from './catalog/Journals.tsx'
import { PersonPage } from './catalog/PersonPage.tsx'
import { SearchPage } from './catalog/SearchPage.tsx'
import { StatisticsPage } from './catalog/StatisticsPage.tsx'
import { Desk } from './manuscripts/Desk.tsx'
import { DeskManuscript } from './manuscripts/DeskManuscript.tsx'
import { ManuscriptPage, NewManuscript } from './manuscripts/ManuscriptPage.tsx'
import { MyManuscripts } from './manuscripts/MyManuscripts.tsx'
import { ReviewPage } from './manuscripts/ReviewPage.tsx'
import { ReviewTasks } from './manuscripts/ReviewTasks.tsx'
import { Admin } from './pages/Admin.tsx'
import { Help } from './pages/Help.tsx'
import { ProfileForm } from './pages/ProfileForm.tsx'

const PAGES: Page[] = [
  { path: '/jurnal', label: 'Jurnal' },
  { path: '/cari', label: 'Cari artikel' },
  { path: '/statistik', label: 'Statistik' },
  { path: '/naskah', label: 'Naskah saya', access: 'user' },
  { path: '/tinjauan', label: 'Tinjauan', access: 'reviewer' },
  { path: '/redaksi', label: 'Redaksi', access: 'editor' },
  { path: '/kelola', label: 'Kelola', access: 'admin' },
  { path: '/akun', label: 'Akun', access: 'user' },
  { path: '/bantuan', label: 'Bantuan' },
]

const BRAND = (
  <>
    <img src="/logo.svg" alt="" className="size-10 shrink-0" />
    <span className="min-w-0">
      <span className="block font-serif text-base leading-tight font-semibold sm:text-xl sm:tracking-wide">UNICAL ASSOCIATES</span>
      <span className="hidden text-xs text-muted sm:block">Arsip dan alur naskah jurnal ilmiah</span>
    </span>
  </>
)

export default function App() {
  const { path, parts: [route = '', item], query } = useRoute()
  // undefined: masih diperiksa; null: belum masuk
  const [user, setUser] = useState<User | null>()
  const [error, setError] = useState('')

  useEffect(() => {
    baseApi.me().then(setUser, (reason: ApiError) => (reason.status === 401 ? setUser(null) : setError(reason.message)))
  }, [])

  /** Muat ulang halamannya, supaya tidak ada data orang sebelumnya yang tertinggal di memori. */
  const leave = () => location.assign('/')

  if (error) return <Notice>{error}</Notice>
  if (user === undefined) return null

  const id = Number(item)
  const missing = <Missing>Halaman ini tidak ada.</Missing>

  function publicPage() {
    switch (route) {
      case '': return <Home />
      case 'jurnal': return id ? <JournalPage key={id} id={id} /> : item ? missing : <Journals />
      case 'nomor': return id ? <IssuePage key={id} id={id} /> : missing
      case 'artikel': return id ? <ArticlePage key={id} id={id} /> : missing
      case 'penulis': return id ? <PersonPage key={id} id={id} /> : missing
      case 'cari': return <SearchPage query={query} />
      case 'statistik': return <StatisticsPage />
      case 'bantuan': return <Help />
      default: return null
    }
  }

  function memberPage(user: User) {
    switch (route) {
      case 'naskah': return item === 'baru' ? <NewManuscript user={user} /> : id ? <ManuscriptPage key={id} id={id} /> : <MyManuscripts />
      case 'akun': return <Account user={user} data="Naskah Anda yang belum terbit" onRemoved={leave}><ProfileForm /></Account>
      case 'tinjauan': if (user.role === 'reviewer') return id ? <ReviewPage key={id} id={id} /> : <ReviewTasks />; break
      case 'redaksi': if (user.role === 'editor') return id ? <DeskManuscript key={id} id={id} /> : <Desk />; break
      case 'kelola': if (user.role === 'admin') return <Admin me={user} />
    }
    return missing
  }

  function login() {
    const signedIn = (user: User) => {
      setUser(user)
      if (route === 'masuk') navigate(user.role === 'editor' ? '/redaksi' : user.role === 'reviewer' ? '/tinjauan' : '/naskah', true)
    }
    return <Login intro="Akun hanya diperlukan untuk mengirim, meninjau, dan mengelola naskah. Membaca artikel tidak perlu akun." onSignedIn={signedIn} />
  }

  const closed = ['masuk', 'naskah', 'akun', 'tinjauan', 'redaksi', 'kelola'].includes(route)
  return (
    <Shell
      brand={BRAND} pages={PAGES} user={user} path={path}
      footer="UNICAL ASSOCIATES, edisi terbuka. ID artikel di situs ini adalah pengenal lokal, bukan DOI."
      onLogout={() => void baseApi.logout().catch(() => undefined).then(leave)}
    >
      {publicPage() ?? (closed && !user ? login() : user ? memberPage(user) : missing)}
    </Shell>
  )
}
