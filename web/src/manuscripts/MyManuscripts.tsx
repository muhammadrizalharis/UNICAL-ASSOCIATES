import { STATUS } from '../../../shared/api.ts'
import { day } from '../base/format.ts'
import { useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Empty, Notice, Tag } from '../base/ui.tsx'
import { api } from '../lib.ts'

export function MyManuscripts() {
  const { data, error } = useData(api.manuscripts)
  const create = <a href="/naskah/baru" className="inline-flex min-h-9 items-center rounded bg-brand px-3 text-sm font-semibold text-on-brand hover:brightness-110">Tulis naskah baru</a>
  return (
    <PageBody title="Naskah saya" action={create}>
      <Notice>{error}</Notice>
      {data?.length === 0 && <Empty>Belum ada naskah. Mulai dari tombol di atas.</Empty>}
      <ul className="grid gap-3">
        {data?.map(({ id, title, journal, status, version, updated_at: at }) => (
          <li key={id} className="flex flex-wrap items-start justify-between gap-3 rounded border border-line bg-panel p-4">
            <div className="min-w-0 flex-1 basis-60">
              <h2 className="font-serif text-lg font-semibold break-words"><a href={`/naskah/${id}`} className="text-text hover:text-brand hover:underline">{title}</a></h2>
              <p className="text-sm text-muted">{journal} · versi {version} · diperbarui {day(at)}</p>
            </div>
            <Tag>{STATUS[status]}</Tag>
          </li>
        ))}
      </ul>
    </PageBody>
  )
}
