import type { ReservoirKind, Stage, SystemType } from './types'

export const STAGES: { value: Stage; label: string }[] = [
  { value: 'germinacion', label: 'Germinación' },
  { value: 'plantula', label: 'Plántula' },
  { value: 'vegetativa', label: 'Vegetativa' },
  { value: 'floracion', label: 'Floración' },
  { value: 'secado', label: 'Secado' },
  { value: 'finalizada', label: 'Finalizada' },
]

export const stageLabel = (stage: Stage) => STAGES.find((s) => s.value === stage)?.label ?? stage

export const SYSTEM_LABEL: Record<SystemType, string> = {
  sustrato: 'Sustrato',
  hidro: 'Hidroponía',
}

export const RESERVOIR_LABEL: Record<ReservoirKind, string> = {
  cambio: 'Cambio de solución',
  ajuste: 'Ajuste',
  lectura: 'Lectura',
}

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())

/** "Día N" de una etapa: el día en que empieza es el Día 1. */
export function dayOf(startedAt: string, now = new Date()): number {
  const diff = startOfDay(now).getTime() - startOfDay(new Date(startedAt)).getTime()
  return Math.max(1, Math.round(diff / 86_400_000) + 1)
}

export function timeAgo(iso: string, now = new Date()): string {
  const date = new Date(iso)
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000)
  if (seconds < 10) return 'ahora'
  if (seconds < 60) return `hace ${seconds} s`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `hace ${minutes} min`
  const days = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000)
  if (days === 0) return `hace ${Math.round(minutes / 60)} h`
  if (days === 1) return 'ayer'
  if (days < 30) return `hace ${days} días`
  return formatDate(iso)
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('es', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })

export const num = (value: number | null | undefined, digits = 2) =>
  value == null ? '—' : value.toFixed(digits)

/** 42200 -> "42 200" (separador de miles como en el mockup) */
export const thousands = (n: number) =>
  Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009')

/** 42200 -> "42.2k" */
export const compactLux = (lux: number) => (lux >= 1000 ? `${(lux / 1000).toFixed(1)}k` : String(Math.round(lux)))

export const pad2 = (n: number) => String(n).padStart(2, '0')

/** Valor para <input type="datetime-local"> en hora local. */
export function toLocalInput(date = new Date()): string {
  const d = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return d.toISOString().slice(0, 16)
}

export const fromLocalInput = (value: string) => new Date(value).toISOString()

/** 'YYYY-MM-DD' de un <input type="date"> -> mediodía local en ISO (evita saltos de día por zona horaria). */
export const fromLocalDate = (value: string) => new Date(`${value}T12:00`).toISOString()

export const todayISODate = () => toLocalInput().slice(0, 10)

/** Convierte un campo de formulario en número o null. Acepta coma decimal. */
export function parseNum(value: FormDataEntryValue | null): number | null {
  if (value == null) return null
  const text = String(value).trim().replace(',', '.')
  if (text === '') return null
  const n = Number(text)
  return Number.isFinite(n) ? n : null
}

export function textOrNull(value: FormDataEntryValue | null): string | null {
  const text = value == null ? '' : String(value).trim()
  return text === '' ? null : text
}
