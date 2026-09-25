import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api } from '../lib/api'
import { parseNum, stageLabel } from '../lib/format'
import type { AlertRule, AlertSettings, MetricKey, Stage } from '../lib/types'
import { Button, ErrorText, NumberInput, Spinner } from './ui'

const GENERAL: { metric: MetricKey; label: string; unit: string }[] = [
  { metric: 'temp', label: 'Temperatura', unit: '°C' },
  { metric: 'rh', label: 'Humedad', unit: '%' },
  { metric: 'vpd', label: 'VPD', unit: 'kPa' },
  { metric: 'lux', label: 'Luz', unit: 'lx' },
]
const VPD_STAGES: Stage[] = ['plantula', 'vegetativa', 'floracion']

// Valores de referencia habituales para cultivo indoor; son un punto de partida, no una regla.
const SUGGESTED: Record<string, [number, number]> = {
  'temp|': [20, 28],
  'rh|': [40, 70],
  'vpd|plantula': [0.4, 0.8],
  'vpd|vegetativa': [0.8, 1.2],
  'vpd|floracion': [1.2, 1.6],
}

type Values = Record<string, { min: string; max: string }>
const key = (metric: MetricKey, stage: Stage | null = null) => `${metric}|${stage ?? ''}`

function toValues(settings: AlertSettings): Values {
  const values: Values = {}
  for (const r of settings.rules) {
    values[key(r.metric, r.stage)] = { min: r.min?.toString() ?? '', max: r.max?.toString() ?? '' }
  }
  return values
}

function RangeRow({
  id,
  label,
  unit,
  values,
  onChange,
}: {
  id: string
  label: string
  unit: string
  values: Values
  onChange: (id: string, field: 'min' | 'max', value: string) => void
}) {
  const v = values[id] ?? { min: '', max: '' }
  return (
    <div className="grid grid-cols-[1fr_5.5rem_5.5rem] items-center gap-2">
      <span className="text-sm">
        {label} <span className="font-mono text-xs text-muted">{unit}</span>
      </span>
      <NumberInput aria-label={`${label} mínimo`} placeholder="mín" value={v.min} onChange={(e) => onChange(id, 'min', e.target.value)} />
      <NumberInput aria-label={`${label} máximo`} placeholder="máx" value={v.max} onChange={(e) => onChange(id, 'max', e.target.value)} />
    </div>
  )
}

function Editor({ spaceId, settings, onDone }: { spaceId: number; settings: AlertSettings; onDone: () => void }) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<Values>(() => toValues(settings))
  const [reminder, setReminder] = useState(settings.watering_reminder_hours?.toString() ?? '')

  const save = useMutation({
    mutationFn: () => {
      const rules: AlertRule[] = Object.entries(values).flatMap(([id, v]) => {
        const [metric, stage] = id.split('|') as [MetricKey, string]
        const min = parseNum(v.min)
        const max = parseNum(v.max)
        return min == null && max == null ? [] : [{ metric, stage: (stage || null) as Stage | null, min, max }]
      })
      return api.saveAlertSettings(spaceId, { rules, watering_reminder_hours: parseNum(reminder) })
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      onDone()
    },
  })

  const onChange = (id: string, field: 'min' | 'max', value: string) =>
    setValues({ ...values, [id]: { ...(values[id] ?? { min: '', max: '' }), [field]: value } })

  const suggest = () => {
    const next = { ...values }
    for (const [id, [min, max]] of Object.entries(SUGGESTED)) next[id] = { min: String(min), max: String(max) }
    setValues(next)
    if (!reminder) setReminder('48')
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <p className="text-sm text-ink-2">
        Te avisamos cuando un valor sale del rango por más de 3 minutos, y otra vez cuando se normaliza. Deja vacío lo
        que no quieras vigilar.
      </p>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-2">Rangos generales</legend>
        {GENERAL.map((m) => (
          <RangeRow key={m.metric} id={key(m.metric)} label={m.label} unit={m.unit} values={values} onChange={onChange} />
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-1">VPD por etapa</legend>
        <p className="mb-1 text-xs text-muted">Si está definido, reemplaza al VPD general durante esa etapa.</p>
        {VPD_STAGES.map((stage) => (
          <RangeRow
            key={stage}
            id={key('vpd', stage)}
            label={stageLabel(stage)}
            unit="kPa"
            values={values}
            onChange={onChange}
          />
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="label mb-2">Recordatorio de riego</legend>
        <div className="grid grid-cols-[1fr_5.5rem] items-center gap-2">
          <span className="text-sm">Avisar si una planta no se riega en</span>
          <NumberInput aria-label="Horas sin riego" placeholder="horas" value={reminder} onChange={(e) => setReminder(e.target.value)} />
        </div>
      </fieldset>

      <ErrorText error={save.error} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={suggest}>
          Usar valores sugeridos
        </Button>
        <Button type="submit" disabled={save.isPending} className="flex-1">
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </Button>
      </div>
    </form>
  )
}

export function AlertSettingsForm({ spaceId, onDone }: { spaceId: number; onDone: () => void }) {
  const settings = useQuery({ queryKey: ['alert-settings', spaceId], queryFn: () => api.alertSettings(spaceId) })
  if (settings.isPending) return <Spinner />
  if (settings.error) return <ErrorText error={settings.error} />
  return <Editor spaceId={spaceId} settings={settings.data} onDone={onDone} />
}
