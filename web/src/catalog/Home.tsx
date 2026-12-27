import { useCallback, useEffect } from 'react'
import { SITE } from '../base/api.ts'
import { useData } from '../base/hooks.ts'
import { Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'
import { ArticleList } from './ArticleList.tsx'
import { JournalCards } from './Journals.tsx'
import { SearchBox } from './SearchBox.tsx'

export function Home() {
  const { data, error } = useData(useCallback(() => Promise.all([api.search(''), api.journals()]), []))
  useEffect(() => {
    document.title = `Arsip jurnal ilmiah · ${SITE}`
  }, [])
  return (
    <>
      <div className="border-b border-line bg-raised">
        <div className="mx-auto grid max-w-3xl gap-4 px-4 py-12 sm:py-16">
          <h1 className="font-serif text-3xl leading-tight font-semibold sm:text-4xl">Baca, kutip, dan terbitkan tulisan ilmiah</h1>
          <p className="max-w-xl text-muted">Semua artikel terbuka untuk dibaca. Untuk mengirim naskah, cukup buat akun.</p>
          <SearchBox />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 lg:grid-cols-[1fr_20rem]">
        <section className="min-w-0">
          <h2 className="mb-3 font-serif text-2xl font-semibold">Terbitan terbaru</h2>
          <Notice>{error}</Notice>
          {data && <ArticleList articles={data[0].articles.slice(0, 6)} empty="Belum ada artikel yang terbit." />}
          {data && data[0].total > 6 && <p className="mt-4"><a href="/cari" className="font-medium underline">Lihat semua {data[0].total} artikel</a></p>}
        </section>
        <section className="min-w-0">
          <h2 className="mb-3 font-serif text-2xl font-semibold">Jurnal</h2>
          {data && <JournalCards journals={data[1]} />}
        </section>
      </div>
    </>
  )
}
