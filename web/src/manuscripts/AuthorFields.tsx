import type { Author } from '../../../shared/api.ts'
import { isOrcid, tidyOrcid } from '../../../shared/identifiers.ts'
import { Icon } from '../base/icons.tsx'
import { Button, Input } from '../base/ui.tsx'

/** Daftar penulis yang bisa ditambah, dihapus, dan diurutkan. */
export function AuthorFields({ authors, locked, onChange }: { authors: Author[]; locked: boolean; onChange: (authors: Author[]) => void }) {
  const change = (at: number, part: Partial<Author>) => onChange(authors.map((author, i) => (i === at ? { ...author, ...part } : author)))
  const raise = (at: number) => onChange(authors.with(at - 1, authors[at]!).with(at, authors[at - 1]!))
  return (
    <fieldset className="grid min-w-0 gap-3" disabled={locked}>
      <legend className="mb-1 font-serif text-lg font-semibold">Penulis</legend>
      <p className="text-sm text-muted">
        {locked ? 'Terkunci setelah naskah dikirim.' : 'Isian ini tidak pernah ditampilkan ke peninjau. Jangan menulis nama penulis di dalam naskah.'}
      </p>
      {authors.map((author, i) => (
        <div key={i} role="group" aria-label={`Penulis ${i + 1}`} className="grid gap-3 rounded border border-line p-3 sm:grid-cols-2">
          <Input label="Nama penulis" value={author.name} maxLength={80} onChange={(event) => change(i, { name: event.target.value })} />
          <Input label="Lembaga" value={author.affiliation} maxLength={120} onChange={(event) => change(i, { affiliation: event.target.value })} />
          <div>
            <Input
              label="ORCID (boleh kosong)" value={author.orcid ?? ''} maxLength={40} placeholder="0000-0000-0000-0000"
              onChange={(event) => change(i, { orcid: event.target.value || null })}
              onBlur={(event) => change(i, { orcid: tidyOrcid(event.target.value) || null })}
            />
            {author.orcid && !isOrcid(author.orcid) && <p className="mt-1 text-sm text-danger">Belum benar: angka periksanya tidak cocok.</p>}
          </div>
          {!locked && (
            <div className="flex flex-wrap items-end gap-2">
              {i > 0 && <Button variant="plain" onClick={() => raise(i)}>Naikkan</Button>}
              {authors.length > 1 && (
                <Button variant="plain" aria-label={`Hapus penulis ${i + 1}`} onClick={() => onChange(authors.toSpliced(i, 1))}><Icon name="trash" />Hapus</Button>
              )}
            </div>
          )}
        </div>
      ))}
      {!locked && authors.length < 20 && (
        <Button variant="quiet" className="justify-self-start" onClick={() => onChange([...authors, { name: '', affiliation: '', orcid: null }])}><Icon name="plus" />Tambah penulis</Button>
      )}
    </fieldset>
  )
}
