import type { ReactNode } from 'react'
import { RESERVOIR_LABEL, num, pad2, stageLabel, timeAgo } from '../lib/format'
import type { ActivityItem, ReservoirKind, Stage } from '../lib/types'
import { IconAlert, IconCheck, IconDrop, IconFlask, IconNote, IconSprout } from './icons'

const ICONS = {
  riego: IconDrop,
  nota: IconNote,
  tanque: IconFlask,
  etapa: IconSprout,
  alerta: IconAlert,
}

const TITLES = {
  riego: 'Riego',
  nota: 'Nota',
  tanque: 'Tanque',
  etapa: 'Cambio de etapa',
  alerta: 'Alerta',
}

const n = (v: unknown) => num(typeof v === 'number' ? v : null)

function describe(item: ActivityItem): ReactNode {
  const d = item.data
  switch (item.kind) {
    case 'riego': {
      const parts = []
      if (d.ec_in != null || d.ec_runoff != null)
        parts.push(`EC ${n(d.ec_in)} → runoff ${n(d.ec_runoff)}`)
      if (d.ph_in != null) parts.push(`pH ${n(d.ph_in)}`)
      if (d.volume_ml != null) parts.push(`${d.volume_ml} ml`)
      return <span className="font-mono">{parts.join(' · ') || 'Sin mediciones'}</span>
    }
    case 'nota':
      return (
        <span className="italic">
          “{String(d.text)}”
          {Number(d.photos) > 0 && (
            <span className="ml-1.5 font-mono not-italic text-muted">
              · {String(d.photos)} foto{Number(d.photos) > 1 ? 's' : ''}
            </span>
          )}
        </span>
      )
    case 'tanque': {
      const parts = [RESERVOIR_LABEL[d.kind as ReservoirKind]]
      if (d.ec != null) parts.push(`EC ${n(d.ec)}`)
      if (d.ph != null) parts.push(`pH ${n(d.ph)}`)
      if (d.volume_l != null) parts.push(`${d.volume_l} L`)
      return <span className="font-mono">{parts.join(' · ')}</span>
    }
    case 'etapa':
      return <span>Pasa a {stageLabel(d.stage as Stage).toLowerCase()}</span>
    case 'alerta':
      return <span>{String(d.detail)}</span>
  }
}

export function ActivityTimeline({
  items,
  showPlant = true,
}: {
  items: ActivityItem[]
  showPlant?: boolean
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted">Todavía no hay actividad registrada.</p>
  }
  return (
    <ol className="relative">
      {items.map((item, i) => {
        const resolved = item.kind === 'alerta' && item.data.status === 'resuelta'
        const Icon = resolved ? IconCheck : ICONS[item.kind]
        const title = item.kind === 'alerta' ? String(item.data.title) : TITLES[item.kind]
        return (
          <li key={`${item.kind}-${item.id}`} className="relative flex gap-4 pb-6 last:pb-0">
            {i < items.length - 1 && (
              <span className="absolute top-11 bottom-0 left-[21px] w-px bg-line" aria-hidden />
            )}
            <span
              className={`grid size-11 shrink-0 place-items-center rounded-xl border bg-card ${
                item.kind === 'alerta' && !resolved ? 'border-warn/40 text-warn' : 'border-line text-ink-2'
              }`}
            >
              <Icon />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[15px]">
                  <span className="font-medium">{title}</span>
                  {showPlant && item.kind !== 'alerta' && item.plant_number != null && (
                    <span className="text-muted"> · Planta {pad2(item.plant_number)}</span>
                  )}
                </p>
                <time dateTime={item.at} className="shrink-0 font-mono text-xs text-muted">
                  {timeAgo(item.at)}
                </time>
              </div>
              <p className="mt-0.5 text-sm break-words text-ink-2">{describe(item)}</p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
