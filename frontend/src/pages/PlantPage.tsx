import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { NoteForm, StageForm, WateringForm } from '../components/forms'
import { IconDrop, IconMore, IconNote, IconSprout, IconTrash } from '../components/icons'
import { PlantHeading, Reading } from '../components/PlantCard'
import {
  BackLink,
  Button,
  ErrorText,
  RoundButton,
  SectionTitle,
  Sheet,
  Spinner,
} from '../components/ui'
import { WateringCharts } from '../components/WateringCharts'
import { api } from '../lib/api'
import { dayOf, formatDate, formatDateTime, num, pad2, stageLabel } from '../lib/format'

type SheetKind = 'riego' | 'nota' | 'etapa' | 'opciones'

const SHEET_TITLES: Record<SheetKind, string> = {
  riego: 'Nuevo riego',
  nota: 'Nueva nota',
  etapa: 'Cambiar etapa',
  opciones: 'Opciones de la planta',
}

export function PlantPage() {
  const plantId = Number(useParams().plantId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [sheet, setSheet] = useState<SheetKind | null>(null)
  const [photo, setPhoto] = useState<string | null>(null)
  const close = () => setSheet(null)

  const plant = useQuery({ queryKey: ['plant', plantId], queryFn: () => api.plant(plantId) })
  const spaceId = plant.data?.space_id
  const waterings = useQuery({
    queryKey: ['waterings', plantId],
    queryFn: () => api.waterings(plantId),
  })
  const notes = useQuery({
    queryKey: ['notes', spaceId, plantId],
    queryFn: () => api.notes(spaceId!, plantId),
    enabled: spaceId != null,
  })

  const invalidate = () => queryClient.invalidateQueries()
  const deleteWatering = useMutation({ mutationFn: api.deleteWatering, onSuccess: invalidate })
  const deleteNote = useMutation({ mutationFn: api.deleteNote, onSuccess: invalidate })
  const retire = useMutation({
    mutationFn: () => api.updatePlant(plantId, { active: false }),
    onSuccess: async () => {
      await invalidate()
      navigate(`/espacios/${spaceId}`)
    },
  })
  const remove = useMutation({
    mutationFn: () => api.deletePlant(plantId),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: ['plant', plantId] })
      await invalidate()
      navigate(`/espacios/${spaceId}`)
    },
  })

  if (plant.isPending) return <Spinner />
  if (plant.error) return <ErrorText error={plant.error} />
  const p = plant.data
  const last = p.last_watering

  return (
    <>
      <header className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <BackLink to={`/espacios/${p.space_id}`} />
          <p className="font-mono text-xs tracking-[0.14em] text-muted uppercase">{p.space_name}</p>
        </div>
        <RoundButton label="Opciones de la planta" onClick={() => setSheet('opciones')}>
          <IconMore />
        </RoundButton>
      </header>

      <section className="rounded-3xl border border-line bg-card p-5 sm:p-6">
        <PlantHeading plant={p} />
        <div className="mt-5 grid grid-cols-2 gap-y-4 border-t border-line pt-4 sm:grid-cols-4">
          <Reading label="EC entrada" value={num(last?.ec_in)} unit="mS" />
          <Reading label="EC runoff" value={num(last?.ec_runoff)} unit="mS" />
          <Reading label="pH entrada" value={num(last?.ph_in)} />
          <Reading label="pH runoff" value={num(last?.ph_runoff)} />
        </div>
        <p className="mt-4 font-mono text-xs text-muted">
          Inicio {formatDate(p.started_on + 'T12:00:00')} · {stageLabel(p.stage)} desde{' '}
          {formatDate(p.stage_started_at)}
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => setSheet('riego')}>
            <IconDrop width={16} height={16} /> Riego
          </Button>
          <Button variant="secondary" onClick={() => setSheet('nota')}>
            <IconNote width={16} height={16} /> Nota
          </Button>
          <Button variant="secondary" onClick={() => setSheet('etapa')}>
            <IconSprout width={16} height={16} /> Etapa
          </Button>
        </div>
      </section>

      <section className="mt-8">
        <SectionTitle title="Evolución" />
        {waterings.data && <WateringCharts waterings={waterings.data} />}
      </section>

      {/* minmax(0,…): sin esto la tabla de riegos ensancha la columna y la página en el celular */}
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-2 lg:items-start">
        <section>
          <SectionTitle title="Riegos" aside={waterings.data ? `${waterings.data.length} registros` : undefined} />
          {waterings.data?.length === 0 && <p className="text-sm text-muted">Sin riegos registrados.</p>}
          {!!waterings.data?.length && (
            <div className="overflow-x-auto rounded-3xl border border-line bg-card">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left [&>th]:px-4 [&>th]:py-3 [&>th]:font-normal">
                    <th className="label">Fecha</th>
                    <th className="label text-right">EC in</th>
                    <th className="label text-right">Runoff</th>
                    <th className="label text-right">pH</th>
                    <th className="label text-right">ml</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {waterings.data.map((w) => (
                    <tr key={w.id} className="border-b border-line/60 last:border-0 [&>td]:px-4 [&>td]:py-2.5">
                      <td className="font-sans whitespace-nowrap text-ink-2" title={w.note ?? undefined}>
                        {formatDateTime(w.at)}
                        {w.note && <span className="ml-1 text-muted">·</span>}
                      </td>
                      <td className="text-right">{num(w.ec_in)}</td>
                      <td className="text-right">{num(w.ec_runoff)}</td>
                      <td className="text-right">{num(w.ph_in)}</td>
                      <td className="text-right text-ink-2">{w.volume_ml ?? '—'}</td>
                      <td className="w-10 text-right">
                        <button
                          aria-label="Eliminar riego"
                          className="text-muted hover:text-danger"
                          onClick={() => confirm('¿Eliminar este riego?') && deleteWatering.mutate(w.id)}
                        >
                          <IconTrash width={16} height={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-8">
          <div>
            <SectionTitle title="Notas" />
            {notes.data?.length === 0 && <p className="text-sm text-muted">Sin notas.</p>}
            <ul className="flex flex-col gap-3">
              {notes.data?.map((n) => (
                <li key={n.id} className="rounded-2xl border border-line bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[15px] whitespace-pre-line">{n.text}</p>
                    <button
                      aria-label="Eliminar nota"
                      className="shrink-0 text-muted hover:text-danger"
                      onClick={() => confirm('¿Eliminar esta nota y sus fotos?') && deleteNote.mutate(n.id)}
                    >
                      <IconTrash width={16} height={16} />
                    </button>
                  </div>
                  {n.photos.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {n.photos.map((ph) => (
                        <button key={ph.id} onClick={() => setPhoto(ph.url)} aria-label="Ver foto">
                          <img
                            src={ph.url}
                            alt=""
                            loading="lazy"
                            className="size-20 rounded-xl object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="mt-2 font-mono text-xs text-muted">{formatDateTime(n.at)}</p>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <SectionTitle title="Etapas" />
            <ol className="flex flex-col gap-2">
              {[...p.stage_history].reverse().map((e, i) => (
                <li key={e.id} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className={i === 0 ? 'font-medium' : 'text-ink-2'}>{stageLabel(e.stage)}</span>
                  <span className="font-mono text-xs text-muted">
                    {formatDate(e.started_at)}
                    {i === 0 && ` · Día ${dayOf(e.started_at)}`}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>

      <Sheet open={sheet !== null} onClose={close} title={sheet ? SHEET_TITLES[sheet] : ''}>
        {sheet === 'riego' && <WateringForm plants={[p]} plantId={plantId} onDone={close} />}
        {sheet === 'nota' && (
          <NoteForm spaceId={p.space_id} plants={[p]} plantId={plantId} onDone={close} />
        )}
        {sheet === 'etapa' && (
          <StageForm target={{ kind: 'plant', id: plantId }} current={p.stage} onDone={close} />
        )}
        {sheet === 'opciones' && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink-2">
              Planta {pad2(p.number)} · {p.strain}
            </p>
            <Button variant="secondary" disabled={retire.isPending} onClick={() => retire.mutate()}>
              Retirar del espacio (conserva el historial)
            </Button>
            <Button
              variant="danger"
              disabled={remove.isPending}
              onClick={() => confirm('¿Eliminar la planta y todos sus registros?') && remove.mutate()}
            >
              Eliminar planta
            </Button>
            <ErrorText error={retire.error ?? remove.error} />
          </div>
        )}
      </Sheet>

      <Sheet open={photo !== null} onClose={() => setPhoto(null)} title="Foto">
        {photo && <img src={photo} alt="" className="max-h-[70dvh] w-full rounded-2xl object-contain" />}
      </Sheet>
    </>
  )
}
