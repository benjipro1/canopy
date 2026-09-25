import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type LabelProps,
  type TooltipContentProps,
} from 'recharts'
import { formatDateTime } from '../lib/format'
import type { Watering } from '../lib/types'

// Paleta validada (CVD ΔE 12 sobre #F7F5EF): el color sigue a la serie, igual en EC y pH.
const SERIES = {
  in: { color: '#2E7D55', label: 'Entrada' },
  runoff: { color: '#C98A1E', label: 'Runoff' },
}

interface Point {
  t: number
  in: number | null
  runoff: number | null
}

const shortDate = (t: number) =>
  new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' })

function ChartTooltip({ active, payload, label, unit }: TooltipContentProps & { unit: string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-line bg-card px-3 py-2 text-xs shadow-sm">
      <p className="mb-1 font-mono text-muted">{formatDateTime(new Date(Number(label)).toISOString())}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-ink">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden />
          <span className="text-ink-2">{SERIES[p.dataKey as keyof typeof SERIES].label}</span>
          <span className="ml-auto font-mono">
            {Number(p.value).toFixed(2)} {unit}
          </span>
        </p>
      ))}
    </div>
  )
}

function Legend() {
  return (
    <div className="flex gap-4 text-xs text-ink-2">
      {Object.values(SERIES).map((s) => (
        <span key={s.label} className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ background: s.color }} aria-hidden />
          {s.label}
        </span>
      ))}
    </div>
  )
}

function MiniChart({ title, unit, data }: { title: string; unit: string; data: Point[] }) {
  const hasRunoff = data.some((d) => d.runoff != null)
  return (
    <figure className="rounded-3xl border border-line bg-card p-5">
      <figcaption className="mb-3 flex items-center justify-between gap-3">
        <span className="label">{title}</span>
        {hasRunoff && <Legend />}
      </figcaption>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 44, bottom: 0, left: -12 }}>
            <CartesianGrid stroke="#E3DED3" strokeDasharray="0" vertical={false} />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={shortDate}
              tick={{ fontSize: 11, fill: '#8B8E86', fontFamily: 'IBM Plex Mono' }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fontSize: 11, fill: '#8B8E86', fontFamily: 'IBM Plex Mono' }}
              axisLine={false}
              tickLine={false}
              width={44}
              tickFormatter={(v: number) => v.toFixed(1)}
            />
            <Tooltip
              content={(props) => <ChartTooltip {...props} unit={unit} />}
              cursor={{ stroke: '#8B8E86', strokeWidth: 1 }}
            />
            {(['in', 'runoff'] as const).map((key) => (
              <Line
                key={key}
                dataKey={key}
                type="linear"
                stroke={SERIES[key].color}
                strokeWidth={2}
                dot={{ r: 3, strokeWidth: 0, fill: SERIES[key].color }}
                activeDot={{ r: 5, stroke: '#F7F5EF', strokeWidth: 2 }}
                connectNulls
                isAnimationActive={false}
                label={(props: LabelProps) =>
                  // Etiqueta directa solo en el último punto
                  props.index === data.length - 1 && props.value != null ? (
                    <text
                      key={`${key}-last`}
                      x={Number(props.x) + 8}
                      y={Number(props.y) + 4}
                      fontSize={11}
                      fontFamily="IBM Plex Mono"
                      fill="#4A4E47"
                    >
                      {Number(props.value).toFixed(2)}
                    </text>
                  ) : (
                    <g key={`${key}-${props.index}`} />
                  )
                }
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </figure>
  )
}

export function WateringCharts({ waterings }: { waterings: Watering[] }) {
  const sorted = [...waterings].sort((a, b) => a.at.localeCompare(b.at))
  const ec = sorted
    .filter((w) => w.ec_in != null || w.ec_runoff != null)
    .map((w) => ({ t: new Date(w.at).getTime(), in: w.ec_in, runoff: w.ec_runoff }))
  const ph = sorted
    .filter((w) => w.ph_in != null || w.ph_runoff != null)
    .map((w) => ({ t: new Date(w.at).getTime(), in: w.ph_in, runoff: w.ph_runoff }))

  if (ec.length < 2 && ph.length < 2) {
    return (
      <p className="rounded-3xl border border-dashed border-line px-5 py-6 text-sm text-muted">
        Registra al menos dos riegos con EC o pH para ver la evolución.
      </p>
    )
  }
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {ec.length >= 2 && <MiniChart title="EC · mS/cm" unit="mS" data={ec} />}
      {ph.length >= 2 && <MiniChart title="pH" unit="" data={ph} />}
    </div>
  )
}
