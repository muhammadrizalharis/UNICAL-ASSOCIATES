import type { ArticleSummary } from '../../../shared/api.ts'
import { Empty } from '../base/ui.tsx'

export function Authors({ authors }: { authors: { id: number; name: string }[] }) {
  return authors.map(({ id, name }, i) => (
    <span key={id}>{i > 0 && ', '}<a href={`/penulis/${id}`} className="hover:underline">{name}</a></span>
  ))
}

/** Daftar artikel seperti di halaman daftar isi jurnal. */
export function ArticleList({ articles, showJournal = true, empty }: { articles: ArticleSummary[]; showJournal?: boolean; empty: string }) {
  if (!articles.length) return <Empty>{empty}</Empty>
  return (
    <ol className="divide-y divide-line border-y border-line">
      {articles.map((article) => (
        <li key={article.id}>
          <article className="grid gap-1 py-4">
            <h3 className="font-serif text-xl leading-snug font-semibold">
              <a href={`/artikel/${article.id}`} className="text-text hover:text-brand hover:underline">{article.title}</a>
            </h3>
            <p className="text-sm"><Authors authors={article.authors} /></p>
            <p className="text-sm text-muted">
              {showJournal && <><i>{article.journal}</i>, Vol. {article.volume} No. {article.number} ({article.year}), </>}
              hlm. {article.first_page}–{article.last_page}
            </p>
            <p className="font-serif text-[0.95rem] text-muted">{article.lead}</p>
          </article>
        </li>
      ))}
    </ol>
  )
}
