import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { FormEvent } from 'react'
import { api } from '../lib/api'
import { timeAgo } from '../lib/format'
import { useNow } from '../lib/live'
import type { Device, Space } from '../lib/types'
import { IconTrash } from './icons'
import { Button, Chip, ErrorText, Field, Input, SectionTitle, Select } from './ui'

function DeviceRow({ device, spaces }: { device: Device; spaces: Space[] }) {
  const queryClient = useQueryClient()
  const now = useNow()
  const invalidate = () => queryClient.invalidateQueries()
  const save = useMutation({
    mutationFn: (body: { name: string | null; space_id: number | null }) => api.updateDevice(device.id, body),
    onSuccess: invalidate,
  })
  const remove = useMutation({ mutationFn: () => api.deleteDevice(device.id), onSuccess: invalidate })

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const space = String(f.get('space_id'))
    save.mutate({ name: String(f.get('name')).trim() || null, space_id: space ? Number(space) : null })
  }

  return (
    <li className="rounded-3xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2">
            <span
              className={`size-2 rounded-full ${device.online ? 'bg-accent' : 'bg-muted/50'}`}
              aria-label={device.online ? 'En línea' : 'Desconectado'}
            />
            <span className="font-medium">{device.name ?? device.device_id}</span>
            {!device.claimed && <Chip className="border-warn/40 bg-warn/10 text-warn">Nuevo</Chip>}
          </p>
          <p className="mt-1 font-mono text-xs text-muted">
            {device.device_id}
            {device.firmware && ` · fw ${device.firmware}`}
            {' · '}
            {device.online ? 'en línea' : device.last_seen ? `visto ${timeAgo(device.last_seen, now)}` : 'sin datos'}
          </p>
        </div>
        <button
          aria-label="Eliminar dispositivo"
          className="text-muted hover:text-danger"
          disabled={remove.isPending}
          onClick={() =>
            confirm(`¿Eliminar ${device.name ?? device.device_id} y todas sus lecturas?`) && remove.mutate()
          }
        >
          <IconTrash width={16} height={16} />
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <Field label="Nombre">
          <Input name="name" defaultValue={device.name ?? ''} placeholder="Sensor carpa A" maxLength={120} />
        </Field>
        <Field label="Espacio">
          <Select name="space_id" defaultValue={device.space_id ?? ''}>
            <option value="">Sin asignar</option>
            {spaces.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
        </Field>
        <Button type="submit" variant={device.claimed ? 'secondary' : 'primary'} disabled={save.isPending}>
          {save.isPending ? 'Guardando…' : device.claimed ? 'Guardar' : 'Vincular'}
        </Button>
      </form>
      <ErrorText error={save.error ?? remove.error} />
    </li>
  )
}

export function DevicesSection() {
  const devices = useQuery({ queryKey: ['devices'], queryFn: api.devices })
  const spaces = useQuery({ queryKey: ['spaces'], queryFn: api.spaces })

  return (
    <section className="mb-10">
      <SectionTitle title="Dispositivos" aside={devices.data ? `${devices.data.length} nodo${devices.data.length === 1 ? '' : 's'}` : undefined} />
      <ErrorText error={devices.error ?? spaces.error} />
      {devices.data?.length === 0 && (
        <div className="rounded-3xl border border-dashed border-line p-5 text-sm text-ink-2">
          <p className="font-medium text-ink">Todavía no se detectó ningún sensor.</p>
          <p className="mt-1">
            Cuando un ESP32 publique en el broker MQTT aparecerá aquí para vincularlo a un espacio. Para probar sin
            hardware: <code className="font-mono text-xs">python tools/simulator.py</code>
          </p>
        </div>
      )}
      <ul className="flex flex-col gap-3">
        {/* El <Select> de espacio no es controlado: sin las opciones cargadas mostraría "Sin asignar" y al guardar desvincularía */}
        {spaces.data &&
          devices.data?.map((d) => <DeviceRow key={d.id} device={d} spaces={spaces.data} />)}
      </ul>
    </section>
  )
}
