import { Link } from 'react-router'
import { compactLux, thousands, timeAgo } from '../lib/format'
import { useNow } from '../lib/live'
import type { Environment } from '../lib/types'
import { IconArrowRight, IconClock } from './icons'

/** Una lectura más vieja que esto se considera "sin datos en vivo" (el nodo publica cada 60 s). */
const STALE_MS = 3 * 60_000

interface Metric {
  label: string
  value: string
  unit?: string
  caption: string
}

/**
 * Tarjeta "Ambiente · el aire compartido" del mockup.
 * Muestra la última lectura del ESP32 del espacio; se actualiza en vivo por WebSocket.
 */
export function EnvironmentCard({ spaceId, env }: { spaceId: number; env?: Environment }) {
  const now = useNow(5_000)
  const r = env?.reading ?? null
  const hasDevice = (env?.devices.length ?? 0) > 0
  const live = !!r && now.getTime() - new Date(r.time).getTime() < STALE_MS && env!.devices.some((d) => d.online)

  const empty = (caption: string) => ({ value: '—', caption })
  const metrics: Metric[] = [
    { label: 'Temp', unit: '°C', ...(r?.temp != null ? { value: r.temp.toFixed(1), caption: 'Aire' } : empty('Sin dato')) },
    { label: 'Humedad', unit: '%', ...(r?.rh != null ? { value: Math.round(r.rh).toString(), caption: 'Relativa' } : empty('Sin dato')) },
    { label: 'Lux', ...(r?.lux != null ? { value: compactLux(r.lux), caption: `${thousands(r.lux)} lx` } : empty('Sin dato')) },
    { label: 'VPD', unit: 'kPa', value: r?.vpd != null ? r.vpd.toFixed(2) : '—', caption: 'Calculado · temp + HR' },
  ]

  return (
    <section
      aria-label="Ambiente"
      className="rounded-[28px] bg-gradient-to-b from-forest to-forest-2 p-6 text-white shadow-[0_18px_40px_-20px_rgba(20,32,26,0.55)]"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="font-mono text-[11px] tracking-[0.18em] text-forest-muted uppercase">
          Ambiente · el aire compartido
        </span>
        <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs text-forest-muted">
          {live ? (
            <>
              <span className="relative flex size-2" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-leaf opacity-60" />
                <span className="relative inline-flex size-2 rounded-full bg-leaf" />
              </span>
              en vivo
            </>
          ) : (
            <>
              <IconClock width={14} height={14} /> {r ? timeAgo(r.time, now) : 'sin datos'}
            </>
          )}
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-2">
        {metrics.map((m, i) => (
          <div
            key={m.label}
            className={[
              'py-4',
              i % 2 === 1 ? 'border-l border-forest-line pl-5' : 'pr-4',
              i < 2 ? 'border-b border-forest-line' : '',
            ].join(' ')}
          >
            <dt className="flex items-center gap-2 font-mono text-[11px] tracking-[0.18em] text-forest-muted uppercase">
              {m.label}
              <span
                className={`size-1.5 rounded-full ${live && m.value !== '—' ? 'bg-leaf' : 'bg-forest-muted/60'}`}
                aria-hidden
              />
            </dt>
            <dd className="mt-2">
              <span className={`font-mono text-4xl font-medium tracking-tight ${live ? '' : 'text-white/60'}`}>
                {m.value}
              </span>
              {m.unit && <span className="ml-1 font-mono text-sm text-forest-muted">{m.unit}</span>}
              <p className="mt-2 font-mono text-[10px] tracking-[0.14em] text-forest-muted uppercase">
                {m.caption}
              </p>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 border-t border-forest-line pt-4">
        <p className="font-mono text-xs text-forest-muted">
          Última lectura · {r ? timeAgo(r.time, now) : '—'}
          {hasDevice && !live && r && <span className="text-[#E6B95C]"> · el sensor no está reportando</span>}
        </p>
        {hasDevice ? (
          <Link
            to={`/espacios/${spaceId}/ambiente`}
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-white/90 hover:text-white"
          >
            Ver historial <IconArrowRight width={16} height={16} />
          </Link>
        ) : (
          <Link to="/ajustes" className="mt-3 inline-flex items-center gap-1.5 text-sm text-white/90 hover:text-white">
            Conecta un sensor para datos en vivo <IconArrowRight width={16} height={16} />
          </Link>
        )}
      </div>
    </section>
  )
}
