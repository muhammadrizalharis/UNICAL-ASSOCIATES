import type { Tally } from '../../../shared/api.ts'
import { count } from '../base/format.ts'
import { useData } from '../base/hooks.ts'
import { Icon } from '../base/icons.tsx'
import { PageBody } from '../base/Shell.tsx'
import { Card, Empty, Meter, Notice } from '../base/ui.tsx'
import { api } from '../lib.ts'

function Bars({ rows }: { rows: Tally[] }) {
  if (!rows.length) return <Empty>Belum ada data.</Empty>
  const most = Math.max(...rows.map((row) => row.count))
  return (
    <ul className="grid gap-3">
      {rows.map(({ label, count: value }) => (
        <li key={label} className="grid gap-1 text-sm">
          <span className="flex justify-between gap-3"><span className="min-w-0 break-words">{label}</span><b>{count(value)}</b></span>
          <Meter label={label} value={value} max={most} />
        </li>
      ))}
    </ul>
  )
}

export function StatisticsPage() {
  const { data, error } = useData(api.statistics)
  const download = <a href="/api/statistics/csv" download className="inline-flex min-h-9 items-center gap-2 rounded border border-line bg-panel px-3 text-sm hover:bg-raised"><Icon name="download" />Daftar artikel (CSV)</a>
  return (
    <PageBody wide title="Statistik terbitan" action={download}>
      <Notice>{error}</Notice>
      {data && (
        <>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {([
              ['Artikel', data.totals.articles], ['Jurnal', data.totals.journals], ['Nomor terbitan', data.totals.issues],
              ['Penulis', data.totals.authors], ['Penulis per artikel', data.authors_per_article],
            ] as const).map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse justify-end border-t-2 border-brand bg-panel p-3">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="font-serif text-3xl font-semibold">{count(value)}</dd>
              </div>
            ))}
          </dl>
          <div className="grid items-start gap-4 md:grid-cols-2">
            <Card title="Artikel per tahun"><Bars rows={data.years} /></Card>
            <Card title="Artikel per jurnal"><Bars rows={data.journals} /></Card>
            <Card title="Kata kunci terbanyak"><Bars rows={data.keywords} /></Card>
          </div>
        </>
      )}
    </PageBody>
  )
}
