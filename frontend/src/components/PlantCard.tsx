import { Link } from 'react-router'
import { dayOf, num, pad2, stageLabel, timeAgo } from '../lib/format'
import type { PlantSummary } from '../lib/types'
import { IconArrowUpRight, IconDrop } from './icons'
import { Chip } from './ui'

export function PlantHeading({ plant }: { plant: PlantSummary }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="flex items-baseline gap-2.5">
          <span className="label shrink-0">Planta {pad2(plant.number)}</span>
          <span className="truncate font-serif text-[22px] leading-tight">{plant.strain}</span>
        </p>
        <p className="mt-1 font-mono text-[13px] text-ink-2">
          {stageLabel(plant.stage)} · Día {dayOf(plant.stage_started_at)}
        </p>
      </div>
      {plant.phenotype && <Chip>{plant.phenotype}</Chip>}
    </div>
  )
}

export function Reading({ label, value, unit }: { label: string; value: string; unit?: string }) {
  return (
    <div>
      <p className="label">{label}</p>
      <p className="mt-1.5">
        <span className="font-mono text-2xl font-medium">{value}</span>
        {unit && value !== '—' && <span className="ml-0.5 font-mono text-xs text-muted">{unit}</span>}
      </p>
    </div>
  )
}

export function PlantCard({ plant }: { plant: PlantSummary }) {
  const w = plant.last_watering
  return (
    <article className="rounded-3xl border border-line bg-card p-5">
      <PlantHeading plant={plant} />

      <div className="my-4 grid grid-cols-3 divide-x divide-line border-y border-line py-3.5 [&>*]:px-1 [&>*:not(:first-child)]:pl-4">
        <Reading label="EC entrada" value={num(w?.ec_in)} unit="mS" />
        <Reading label="EC runoff" value={num(w?.ec_runoff)} unit="mS" />
        <Reading label="pH" value={num(w?.ph_in)} />
      </div>

      <div className="flex items-center justify-between gap-3 text-sm text-ink-2">
        <span className="flex items-center gap-2">
          <IconDrop width={16} height={16} />
          Último riego · {w ? timeAgo(w.at) : 'sin registros'}
        </span>
        <Link
          to={`/plantas/${plant.id}`}
          className="flex items-center gap-1 font-mono text-xs tracking-[0.14em] text-accent uppercase hover:text-accent-strong"
          aria-label={`Ver planta ${pad2(plant.number)} ${plant.strain}`}
        >
          Ver <IconArrowUpRight width={14} height={14} />
        </Link>
      </div>
    </article>
  )
}
