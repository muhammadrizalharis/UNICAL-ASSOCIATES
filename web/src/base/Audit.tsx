import { baseApi } from './api.ts'
import { dateTime } from './format.ts'
import { useData } from './hooks.ts'
import { Notice } from './ui.tsx'

export function Audit() {
  const { data, error } = useData(baseApi.audit)
  return (
    <>
      <Notice>{error}</Notice>
      <ul className="max-h-96 divide-y divide-line overflow-auto text-sm" tabIndex={0} aria-label="Catatan audit">
        {data?.map((entry) => (
          <li key={entry.id} className="grid gap-x-4 py-2 sm:grid-cols-[11rem_1fr]">
            <span className="text-muted">{dateTime(entry.at)}</span>
            <span className="min-w-0 break-words">
              <b className="font-medium">{entry.actor}</b> {entry.action}
              {entry.detail && <span className="text-muted"> · {entry.detail}</span>}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
