import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import { formatDateTime, thousands } from '../lib/format'
import type { EnvRange, Series } from '../lib/types'

// Una sola serie por gráfica: el título la nombra, no hace falta leyenda.
const COLOR = '#2E7D55'
const AXIS_TICK = { fontSize: 11, fill: '#8B8E86', fontFamily: 'IBM Plex Mono' }

type MetricKey = 'temp' | 'rh' | 'vpd' | 'lux'

const METRICS: { key: MetricKey; title: string; unit: string; format: (v: number) => string }[] = [
  { key: 'temp', title: 'Temperatura', unit: '°C', format: (v) => v.toFixed(1) },
  { key: 'rh', title: 'Humedad relativa', unit: '%', format: (v) => v.toFixed(0) },
  { key: 'vpd', title: 'VPD', unit: 'kPa', format: (v) => v.toFixed(2) },
  { key: 'lux', title: 'Luz', unit: 'lx', format: (v) => thousands(v) },
]

interface Point {
  t: number
  value: number | null
}

/** Inserta un hueco (null) donde faltan intervalos, para que la línea se corte si el sensor se desconectó. */
function withGaps(points: Point[], bucketMs: number): Point[] {
  const out: Point[] = []
  points.forEach((p, i) => {
    if (i > 0 && p.t - points[i - 1].t > bucketMs * 2.5) {
      out.push({ t: points[i - 1].t + bucketMs, value: null })
    }
    out.push(p)
  })
  return out
}

/** Marcas del eje X a medianoche local (como mucho ~7), para rangos de varios días. */
function dayTicks(data: Point[]): number[] | undefined {
  if (data.length < 2) return undefined
  const first = data[0].t
  const last = data[data.length - 1].t
  const day = new Date(first)
  day.setHours(24, 0, 0, 0) // próxima medianoche
  const step = Math.max(1, Math.ceil((last - first) / 86_400_000 / 7))
  const ticks: number[] = []
  while (day.getTime() <= last) {
    ticks.push(day.getTime())
    day.setDate(day.getDate() + step)
  }
  return ticks.length >= 2 ? ticks : undefined
}

function stats(values: number[]) {
  if (values.length === 0) return null
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: values.reduce((a, b) => a + b, 0) / values.length,
  }
}

function ChartTooltip({
  active,
  payload,
  label,
  metric,
}: TooltipContentProps & { metric: (typeof METRICS)[number] }) {
  const value = payload?.[0]?.value
  if (!active || value == null) return null
  return (
    <div className="rounded-xl border border-line bg-card px-3 py-2 text-xs shadow-sm">
      <p className="mb-0.5 font-mono text-muted">{formatDateTime(new Date(Number(label)).toISOString())}</p>
      <p className="font-mono text-ink">
        {metric.format(Number(value))} {metric.unit}
      </p>
    </div>
  )
}

function MetricChart({
  metric,
  data,
  range,
}: {
  metric: (typeof METRICS)[number]
  data: Point[]
  range: EnvRange
}) {
  const s = stats(data.flatMap((p) => (p.value == null ? [] : [p.value])))
  const tickFormat = (t: number) =>
    new Date(t).toLocaleString(
      'es',
      range === '24h' ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'short' },
    )
  const gradientId = `fill-${metric.key}`

  return (
    <figure className="rounded-3xl border border-line bg-card p-5">
      <figcaption className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span className="label">
          {metric.title} · {metric.unit}
        </span>
        {s && (
          <span className="font-mono text-xs text-ink-2">
            prom {metric.format(s.avg)} · mín {metric.format(s.min)} · máx {metric.format(s.max)}
          </span>
        )}
      </figcaption>
      <div className="h-44">
        {s ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 6, right: 28, bottom: 0, left: -8 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={COLOR} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={COLOR} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#E3DED3" vertical={false} />
              <XAxis
                dataKey="t"
                type="number"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={tickFormat}
                ticks={range === '24h' ? undefined : dayTicks(data)}
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                minTickGap={40}
              />
              <YAxis
                domain={metric.key === 'lux' ? [0, 'auto'] : ['auto', 'auto']}
                tickFormatter={(v: number) => (metric.key === 'lux' ? `${Math.round(v / 1000)}k` : metric.format(v))}
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                width={48}
              />
              <Tooltip
                content={(props) => <ChartTooltip {...props} metric={metric} />}
                cursor={{ stroke: '#8B8E86', strokeWidth: 1 }}
              />
              <Area
                dataKey="value"
                type="linear"
                stroke={COLOR}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                activeDot={{ r: 4, stroke: '#F7F5EF', strokeWidth: 2, fill: COLOR }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <p className="grid h-full place-items-center text-sm text-muted">Sin datos en este período</p>
        )}
      </div>
    </figure>
  )
}

export function EnvironmentCharts({ series }: { series: Series }) {
  const bucketMs = series.bucket_seconds * 1000
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {METRICS.map((metric) => {
        const points = series.points.map((p) => ({ t: new Date(p.t).getTime(), value: p[metric.key] }))
        return (
          <MetricChart
            key={metric.key}
            metric={metric}
            data={withGaps(points, bucketMs)}
            range={series.range}
          />
        )
      })}
    </div>
  )
}
