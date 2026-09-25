import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'
import { timeAgo } from '../lib/format'
import { IconAlert, IconDrop } from './icons'

/** Alertas activas de un espacio, arriba de todo en la pantalla del espacio. */
export function ActiveAlerts({ spaceId }: { spaceId: number }) {
  const alerts = useQuery({
    queryKey: ['alerts', spaceId, 'activas'],
    queryFn: () => api.alerts({ spaceId, active: true }),
  })
  if (!alerts.data?.length) return null

  return (
    <section aria-label="Alertas activas" className="mb-6 flex flex-col gap-2">
      {alerts.data.map((a) => {
        const Icon = a.kind === 'riego' ? IconDrop : IconAlert
        return (
          <div
            key={a.id}
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-warn/35 bg-warn/8 px-4 py-3"
          >
            <Icon width={18} height={18} className="mt-0.5 shrink-0 text-warn" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium">{a.title}</p>
              <p className="text-sm text-ink-2">{a.detail}</p>
            </div>
            <time className="shrink-0 font-mono text-xs text-muted" dateTime={a.confirmed_at ?? a.started_at}>
              {timeAgo(a.confirmed_at ?? a.started_at)}
            </time>
          </div>
        )
      })}
    </section>
  )
}
