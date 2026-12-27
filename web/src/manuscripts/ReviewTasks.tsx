import { REVIEW_STATUS } from '../../../shared/api.ts'
import { day } from '../base/format.ts'
import { useData } from '../base/hooks.ts'
import { PageBody } from '../base/Shell.tsx'
import { Empty, Notice, Tag } from '../base/ui.tsx'
import { api } from '../lib.ts'

export function ReviewTasks() {
  const { data, error } = useData(api.reviews)
  return (
    <PageBody title="Tugas tinjauan">
      <p className="text-muted">Nama penulis tidak ditampilkan, dan penulis tidak akan mengetahui nama Anda.</p>
      <Notice>{error}</Notice>
      {data?.length === 0 && <Empty>Belum ada tugas. Editor akan menugaskan Anda bila ada naskah yang cocok.</Empty>}
      <ul className="grid gap-3">
        {data?.map(({ id, title, journal, version, status, due_at: due }) => {
          const readable = status === 'waiting' || status === 'done'
          const late = status === 'waiting' && due < Date.now()
          return (
            <li key={id} className="flex flex-wrap items-start justify-between gap-3 rounded border border-line bg-panel p-4">
              <div className="min-w-0 flex-1 basis-60">
                <h2 className="font-serif text-lg font-semibold break-words">{readable ? <a href={`/tinjauan/${id}`} className="text-text hover:text-brand hover:underline">{title}</a> : title}</h2>
                <p className="text-sm text-muted">{journal} · versi {version}</p>
                {status === 'waiting' && <p className={`text-sm ${late ? 'font-semibold text-danger' : 'text-muted'}`}>{late ? 'Terlambat, batasnya' : 'Batas waktu'} {day(due)}</p>}
              </div>
              <Tag>{REVIEW_STATUS[status]}</Tag>
            </li>
          )
        })}
      </ul>
    </PageBody>
  )
}
