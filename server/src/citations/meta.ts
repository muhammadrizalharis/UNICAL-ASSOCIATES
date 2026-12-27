/** Metadata untuk mesin pencari: tag citation_* dan JSON-LD. Semua nilainya berasal dari orang luar, jadi selalu di-escape. */
import type { CitedWork } from './work.ts'

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
export const html = (text: string): string => text.replace(/[&<>"']/g, (sign) => ENTITIES[sign]!)

/** `<` ditulis sebagai kode supaya judul berisi "</script>" tidak menutup elemennya. */
const scriptJson = (value: unknown): string =>
  JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (sign) => `\\u${sign.charCodeAt(0).toString(16).padStart(4, '0')}`)

const day = (at: number) => new Date(at).toISOString().slice(0, 10)

export function citationTags(work: CitedWork): string {
  const tags: [string, string | number | null][] = [
    ['citation_title', work.title],
    ...work.authors.flatMap(({ name, affiliation, orcid }): [string, string | null][] => [
      ['citation_author', name], ['citation_author_institution', affiliation], ['citation_author_orcid', orcid],
    ]),
    ['citation_publication_date', day(work.published_at).replaceAll('-', '/')],
    ['citation_journal_title', work.journal],
    ['citation_journal_abbrev', work.abbreviation],
    ['citation_issn', work.issn],
    ['citation_volume', work.volume],
    ['citation_issue', work.number],
    ['citation_firstpage', work.first_page],
    ['citation_lastpage', work.last_page],
    ['citation_keywords', work.keywords.join('; ')],
    ['citation_abstract_html_url', work.url],
  ]
  return tags.filter(([, value]) => value !== null)
    .map(([name, value]) => `<meta name="${name}" content="${html(String(value))}">`).join('\n    ')
}

export function jsonLd(work: CitedWork): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ScholarlyArticle',
    headline: work.title,
    author: work.authors.map(({ name, affiliation, orcid }) => ({
      '@type': 'Person', name, affiliation: { '@type': 'Organization', name: affiliation },
      ...(orcid && { identifier: `https://orcid.org/${orcid}` }),
    })),
    datePublished: day(work.published_at),
    abstract: work.abstract,
    keywords: work.keywords,
    pageStart: work.first_page,
    pageEnd: work.last_page,
    ...(work.url && { url: work.url }),
    // Pengenal lokal ditandai jelas, supaya tidak dibaca sebagai DOI.
    identifier: { '@type': 'PropertyValue', propertyID: 'ID lokal UNICAL (bukan DOI)', value: work.local_id },
    isPartOf: {
      '@type': 'PublicationIssue', issueNumber: work.number,
      isPartOf: {
        '@type': 'PublicationVolume', volumeNumber: work.volume,
        isPartOf: { '@type': 'Periodical', name: work.journal, ...(work.issn && { issn: work.issn }) },
      },
    },
  }
  return `<script type="application/ld+json">${scriptJson(data)}</script>`
}
