import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'
import { EnvironmentCharts } from '../components/EnvironmentCharts'
import { BackLink, ErrorText, Spinner } from '../components/ui'
import { api } from '../lib/api'
import { cx } from '../lib/cx'
import { stageLabel, timeAgo } from '../lib/format'
import type { EnvRange } from '../lib/types'

const RANGES: { value: EnvRange; label: string }[] = [
  { value: '24h', label: '24 h' },
  { value: '7d', label: '7 días' },
  { value: '30d', label: '30 días' },
  { value: 'ciclo', label: 'Etapa' },
]

const bucketLabel = (seconds: number) =>
  seconds < 3600 ? `${seconds / 60} min` : seconds < 86400 ? `${seconds / 3600} h` : '1 día'

export function EnvironmentPage() {
  const spaceId = Number(useParams().spaceId)
  const [range, setRange] = useState<EnvRange>('24h')

  const space = useQuery({ queryKey: ['space', spaceId], queryFn: () => api.space(spaceId) })
  const environment = useQuery({
    queryKey: ['environment', spaceId],
    queryFn: () => api.environment(spaceId),
  })
  const series = useQuery({
    queryKey: ['readings', spaceId, range],
    queryFn: () => api.readings(spaceId, range),
    placeholderData: keepPreviousData,
  })

  const devices = environment.data?.devices ?? []

  return (
    <>
      <header className="mb-6 flex items-start gap-4">
        <BackLink to={`/espacios/${spaceId}`} />
        <div>
          <p className="font-mono text-xs tracking-[0.14em] text-muted uppercase">{space.data?.name}</p>
          <h1 className="mt-1 font-serif text-4xl leading-none">Ambiente</h1>
        </div>
      </header>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Período" className="inline-flex rounded-full border border-line bg-card p-1">
          {RANGES.map((r) => (
            <button
              key={r.value}
              role="tab"
              aria-selected={range === r.value}
              onClick={() => setRange(r.value)}
              className={cx(
                'rounded-full px-4 py-1.5 text-sm transition-colors',
                range === r.value ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-chip',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        <p className="font-mono text-xs text-muted">
          {devices.length === 0
            ? 'Sin sensores asignados'
            : devices
                .map((d) => `${d.name ?? d.device_id} · ${d.online ? 'en línea' : d.last_seen ? `visto ${timeAgo(d.last_seen)}` : 'sin datos'}`)
                .join('  ·  ')}
        </p>
      </div>

      {series.isPending && <Spinner />}
      <ErrorText error={series.error} />
      {series.data && (
        <div className={cx('transition-opacity', series.isPlaceholderData && 'opacity-50')}>
          <EnvironmentCharts series={series.data} />
          <p className="mt-4 font-mono text-xs text-muted">
            Promedios cada {bucketLabel(series.data.bucket_seconds)}
            {range === 'ciclo' && space.data && ` · desde el inicio de ${stageLabel(space.data.stage).toLowerCase()}`}
            {' · '}VPD de hoja (hoja ≈ 2 °C bajo el aire)
          </p>
        </div>
      )}
    </>
  )
}
