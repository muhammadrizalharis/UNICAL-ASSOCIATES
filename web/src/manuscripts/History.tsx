import { useState, type ReactNode } from 'react'
import { DECISIONS, type Content, type Decision, type Version } from '../../../shared/api.ts'
import { day } from '../base/format.ts'
import { Card, Select } from '../base/ui.tsx'
import { Markdown } from '../markdown/render.ts'

/** Naskah seperti yang dibaca editor dan peninjau. */
export function Paper({ content: { abstract, keywords, body, reply } }: { content: Content }) {
  return (
    <div className="grid min-w-0 gap-4">
      {reply && (
        <section className="border-l-4 border-good pl-4">
          <h3 className="font-semibold">Tanggapan penulis atas tinjauan sebelumnya</h3>
          <p className="font-serif whitespace-pre-line">{reply}</p>
        </section>
      )}
      <section className="border-l-4 border-brand pl-4">
        <h3 className="font-semibold">Abstrak</h3>
        <p className="font-serif leading-relaxed whitespace-pre-line">{abstract}</p>
        <p className="mt-2 text-sm text-muted">Kata kunci: {keywords.join('; ')}</p>
      </section>
      <Markdown source={body} />
    </div>
  )
}

/** Isi naskah dengan pilihan versi. Yang pertama dibuka adalah versi terbaru. */
export function Versions({ versions }: { versions: Version[] }) {
  const [chosen, setChosen] = useState(versions.length)
  const version = versions.find(({ number }) => number === chosen) ?? versions.at(-1)!
  const picker = versions.length > 1 && (
    <Select label="Versi yang dibaca" value={version.number} onChange={(event) => setChosen(Number(event.target.value))}>
      {versions.map(({ number, submitted_at: at }) => <option key={number} value={number}>Versi {number}{at && `, ${day(at)}`}</option>)}
    </Select>
  )
  return <Card title={versions.length > 1 ? version.title : 'Isi naskah'} action={picker}><Paper content={version} /></Card>
}

/** Surat keputusan, dari yang terbaru. `children` diletakkan di bawah surat untuk versi itu. */
export function Decisions({ decisions, children }: { decisions: (Decision & { editor?: string | null })[]; children?: (version: number) => ReactNode }) {
  return decisions.toReversed().map(({ version, decision, letter, created_at: at, editor }) => (
    <Card key={version} title={`Keputusan versi ${version}: ${DECISIONS[decision].toLowerCase()}`}>
      <p className="font-serif whitespace-pre-line">{letter}</p>
      <p className="mt-2 text-sm text-muted">{day(at)}{editor && ` · ${editor}`}</p>
      {children?.(version)}
    </Card>
  ))
}
