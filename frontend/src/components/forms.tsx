import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { api } from '../lib/api'
import {
  RESERVOIR_LABEL,
  STAGES,
  SYSTEM_LABEL,
  fromLocalDate,
  fromLocalInput,
  pad2,
  parseNum,
  textOrNull,
  toLocalInput,
  todayISODate,
} from '../lib/format'
import type { PlantSummary, ReservoirKind, Stage, SystemType } from '../lib/types'
import { IconCamera, IconClose, IconPlus } from './icons'
import { Button, ErrorText, Field, Input, NumberInput, Select, Textarea } from './ui'

/** Envía el formulario y, al terminar, refresca todas las consultas (la app es chica). */
function useSave<T>(fn: (form: FormData) => Promise<T>, onDone: (result: T) => void) {
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries()
      onDone(result)
    },
  })
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    mutation.mutate(new FormData(e.currentTarget))
  }
  return { onSubmit, pending: mutation.isPending, error: mutation.error }
}

function FormShell({
  onSubmit,
  pending,
  error,
  submit,
  children,
}: {
  onSubmit: (e: FormEvent<HTMLFormElement>) => void
  pending: boolean
  error: unknown
  submit: string
  children: ReactNode
}) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      {children}
      <ErrorText error={error} />
      <Button type="submit" disabled={pending} className="mt-1 w-full">
        {pending ? 'Guardando…' : submit}
      </Button>
    </form>
  )
}

function WhenField({ name = 'at' }: { name?: string }) {
  return (
    <Field label="Fecha y hora">
      <Input type="datetime-local" name={name} defaultValue={toLocalInput()} required />
    </Field>
  )
}

function StageSelect({ defaultValue }: { defaultValue?: Stage }) {
  return (
    <Select name="stage" defaultValue={defaultValue ?? 'vegetativa'}>
      {STAGES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </Select>
  )
}

function PlantSelect({
  plants,
  defaultValue,
  allowNone = false,
}: {
  plants: PlantSummary[]
  defaultValue?: number
  allowNone?: boolean
}) {
  return (
    <Field label="Planta">
      <Select name="plant_id" defaultValue={defaultValue ?? (allowNone ? '' : plants[0]?.id)} required={!allowNone}>
        {allowNone && <option value="">Todo el espacio</option>}
        {plants.map((p) => (
          <option key={p.id} value={p.id}>
            Planta {pad2(p.number)} · {p.strain}
            {p.phenotype ? ` (${p.phenotype})` : ''}
          </option>
        ))}
      </Select>
    </Field>
  )
}

// --- Espacio ---
export function SpaceForm({ onDone }: { onDone: (id: number) => void }) {
  const save = useSave(
    (f) =>
      api.createSpace({
        name: String(f.get('name')).trim(),
        system_type: f.get('system_type') as SystemType,
        stage: f.get('stage') as Stage,
      }),
    (space) => onDone(space.id),
  )
  return (
    <FormShell {...save} submit="Crear espacio">
      <Field label="Nombre">
        <Input name="name" placeholder="Carpa A" required maxLength={120} data-autofocus />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Sistema">
          <Select name="system_type" defaultValue="sustrato">
            {Object.entries(SYSTEM_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Etapa">
          <StageSelect />
        </Field>
      </div>
    </FormShell>
  )
}

// --- Planta ---
export function PlantForm({
  spaceId,
  spaceStage,
  onDone,
}: {
  spaceId: number
  spaceStage: Stage
  onDone: () => void
}) {
  const save = useSave(
    (f) =>
      api.createPlant(spaceId, {
        strain: String(f.get('strain')).trim(),
        phenotype: textOrNull(f.get('phenotype')),
        started_on: String(f.get('started_on')),
        stage: f.get('stage') as Stage,
        stage_started_at: fromLocalDate(String(f.get('stage_started_at'))),
      }),
    onDone,
  )
  return (
    <FormShell {...save} submit="Agregar planta">
      <Field label="Variedad">
        <Input name="strain" placeholder="Lemon Haze" required maxLength={120} data-autofocus />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fenotipo" hint="Opcional, ej. P-2">
          <Input name="phenotype" placeholder="P-2" maxLength={40} />
        </Field>
        <Field label="Etapa actual">
          <StageSelect defaultValue={spaceStage} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Inicio del cultivo" hint="Germinación o esqueje">
          <Input type="date" name="started_on" defaultValue={todayISODate()} required />
        </Field>
        <Field label="Etapa actual desde" hint="Para contar el Día N">
          <Input type="date" name="stage_started_at" defaultValue={todayISODate()} required />
        </Field>
      </div>
    </FormShell>
  )
}

// --- Riego ---
export function WateringForm({
  plants,
  plantId,
  onDone,
}: {
  plants: PlantSummary[]
  plantId?: number
  onDone: () => void
}) {
  const save = useSave(
    (f) =>
      api.createWatering(Number(f.get('plant_id') ?? plantId), {
        at: fromLocalInput(String(f.get('at'))),
        ec_in: parseNum(f.get('ec_in')),
        ec_runoff: parseNum(f.get('ec_runoff')),
        ph_in: parseNum(f.get('ph_in')),
        ph_runoff: parseNum(f.get('ph_runoff')),
        volume_ml: parseNum(f.get('volume_ml')),
        note: textOrNull(f.get('note')),
      }),
    onDone,
  )
  return (
    <FormShell {...save} submit="Guardar riego">
      {plantId == null && <PlantSelect plants={plants} />}
      <WhenField />
      <div className="grid grid-cols-2 gap-3">
        <Field label="EC entrada · mS">
          <NumberInput name="ec_in" placeholder="1.36" data-autofocus />
        </Field>
        <Field label="EC runoff · mS">
          <NumberInput name="ec_runoff" placeholder="1.75" />
        </Field>
        <Field label="pH entrada">
          <NumberInput name="ph_in" placeholder="6.0" />
        </Field>
        <Field label="pH runoff">
          <NumberInput name="ph_runoff" placeholder="—" />
        </Field>
      </div>
      <Field label="Volumen · ml">
        <NumberInput name="volume_ml" placeholder="500" />
      </Field>
      <Field label="Comentario">
        <Input name="note" placeholder="Opcional" />
      </Field>
    </FormShell>
  )
}

// --- Nota con fotos ---
export function NoteForm({
  spaceId,
  plants,
  plantId,
  onDone,
}: {
  spaceId: number
  plants: PlantSummary[]
  plantId?: number
  onDone: () => void
}) {
  // Las URLs de vista previa se crean al elegir la foto y se liberan al quitarla o al cerrar
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([])
  const photosRef = useRef(photos)
  useEffect(() => {
    photosRef.current = photos
  }, [photos])
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), [])

  const save = useSave((f) => {
    const body = new FormData()
    body.set('space_id', String(spaceId))
    const plant = plantId ?? f.get('plant_id')
    if (plant) body.set('plant_id', String(plant))
    body.set('text', String(f.get('text')).trim())
    body.set('at', fromLocalInput(String(f.get('at'))))
    photos.forEach((p) => body.append('photos', p.file))
    return api.createNote(body)
  }, onDone)

  return (
    <FormShell {...save} submit="Guardar nota">
      {plantId == null && <PlantSelect plants={plants} allowNone />}
      <Field label="Observación">
        <Textarea name="text" placeholder="Hojas inferiores amarillean levemente" required data-autofocus />
      </Field>
      <WhenField />
      <div className="flex flex-col gap-2">
        <span className="label">Fotos</span>
        <div className="flex flex-wrap gap-2">
          {photos.map((photo) => (
            <div key={photo.url} className="relative">
              <img src={photo.url} alt="" className="size-20 rounded-xl object-cover" />
              <button
                type="button"
                aria-label="Quitar foto"
                onClick={() => {
                  URL.revokeObjectURL(photo.url)
                  setPhotos(photos.filter((p) => p !== photo))
                }}
                className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-ink text-white"
              >
                <IconClose width={12} height={12} />
              </button>
            </div>
          ))}
          <label className="grid size-20 cursor-pointer place-items-center rounded-xl border border-dashed border-line text-muted hover:bg-chip">
            <IconCamera />
            <span className="sr-only">Agregar fotos</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="sr-only"
              onChange={(e) => {
                const added = Array.from(e.target.files ?? []).map((file) => ({
                  file,
                  url: URL.createObjectURL(file),
                }))
                setPhotos([...photos, ...added])
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </div>
    </FormShell>
  )
}

// --- Tanque (hidroponía) ---
export function ReservoirForm({ spaceId, onDone }: { spaceId: number; onDone: () => void }) {
  const [nutrients, setNutrients] = useState<{ name: string; dose: string }[]>([])
  const save = useSave(
    (f) =>
      api.createReservoir(spaceId, {
        at: fromLocalInput(String(f.get('at'))),
        kind: f.get('kind') as ReservoirKind,
        ec: parseNum(f.get('ec')),
        ph: parseNum(f.get('ph')),
        water_temp: parseNum(f.get('water_temp')),
        volume_l: parseNum(f.get('volume_l')),
        nutrients: nutrients
          .filter((n) => n.name.trim())
          .map((n) => ({ name: n.name.trim(), dose: n.dose.trim() || null })),
        note: textOrNull(f.get('note')),
      }),
    onDone,
  )
  const update = (i: number, key: 'name' | 'dose', value: string) =>
    setNutrients(nutrients.map((n, j) => (j === i ? { ...n, [key]: value } : n)))

  return (
    <FormShell {...save} submit="Guardar registro">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo">
          <Select name="kind" defaultValue="lectura">
            {Object.entries(RESERVOIR_LABEL).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Volumen · L">
          <NumberInput name="volume_l" placeholder="40" />
        </Field>
        <Field label="EC · mS">
          <NumberInput name="ec" placeholder="1.2" />
        </Field>
        <Field label="pH">
          <NumberInput name="ph" placeholder="5.8" />
        </Field>
        <Field label="Temp. agua · °C">
          <NumberInput name="water_temp" placeholder="20" />
        </Field>
      </div>
      <WhenField />
      <div className="flex flex-col gap-2">
        <span className="label">Nutrientes</span>
        {nutrients.map((n, i) => (
          <div key={i} className="flex gap-2">
            <Input
              aria-label="Nutriente"
              placeholder="Grow A"
              value={n.name}
              onChange={(e) => update(i, 'name', e.target.value)}
            />
            <Input
              aria-label="Dosis"
              placeholder="2 ml/L"
              value={n.dose}
              onChange={(e) => update(i, 'dose', e.target.value)}
              className="w-32 shrink-0"
            />
          </div>
        ))}
        <Button
          type="button"
          variant="ghost"
          className="self-start px-3"
          onClick={() => setNutrients([...nutrients, { name: '', dose: '' }])}
        >
          <IconPlus width={16} height={16} /> Agregar nutriente
        </Button>
      </div>
      <Field label="Comentario">
        <Input name="note" placeholder="Opcional" />
      </Field>
    </FormShell>
  )
}

// --- Cambio de etapa ---
export function StageForm({
  target,
  current,
  onDone,
}: {
  target: { kind: 'space' | 'plant'; id: number }
  current: Stage
  onDone: () => void
}) {
  const save = useSave<unknown>((f) => {
    const body = {
      stage: f.get('stage') as Stage,
      at: fromLocalInput(String(f.get('at'))),
      apply_to_plants: f.get('apply_to_plants') === 'on',
    }
    return target.kind === 'space'
      ? api.changeSpaceStage(target.id, body)
      : api.changePlantStage(target.id, body)
  }, onDone)

  return (
    <FormShell {...save} submit="Cambiar etapa">
      <Field label="Nueva etapa">
        <StageSelect defaultValue={current} />
      </Field>
      <WhenField />
      {target.kind === 'space' && (
        <label className="flex items-center gap-3 text-sm text-ink-2">
          <input type="checkbox" name="apply_to_plants" defaultChecked className="size-4 accent-accent" />
          Aplicar también a todas las plantas del espacio
        </label>
      )}
    </FormShell>
  )
}
