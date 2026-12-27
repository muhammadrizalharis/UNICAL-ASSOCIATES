import { useCallback } from 'react'
import { useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { api } from '../lib.ts'
import { ArticleList } from './ArticleList.tsx'
import { Missing } from './Journals.tsx'

export function PersonPage({ id }: { id: number }) {
  const { data, error } = useData(useCallback(() => api.person(id), [id]))
  if (!data) return error ? <Missing>{error}</Missing> : null
  return (
    <PageBody title={data.name} above="Penulis">
      <p className="text-muted">{data.affiliation}{data.orcid && ` · ORCID ${data.orcid}`} · {data.articles.length} artikel</p>
      {data.coauthors.length > 0 && (
        <section>
          <h2 className="mb-2 font-serif text-xl font-semibold">Menulis bersama</h2>
          <ul className="flex flex-wrap gap-2 text-sm">
            {data.coauthors.map((person) => (
              <li key={person.id}>
                <a href={`/penulis/${person.id}`} className="inline-block rounded-full border border-line bg-panel px-3 py-1 hover:bg-raised">{person.name} ({person.articles})</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <h2 className="font-serif text-xl font-semibold">Artikel</h2>
      <ArticleList articles={data.articles} empty="Belum ada artikel." />
    </PageBody>
  )
}
