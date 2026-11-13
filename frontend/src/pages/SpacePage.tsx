import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ActiveAlerts } from '../components/ActiveAlerts'
import { ActivityTimeline } from '../components/ActivityTimeline'
import { AlertSettingsForm } from '../components/AlertSettingsForm'
import { EnvironmentCard } from '../components/EnvironmentCard'
import { NoteForm, PlantForm, ReservoirForm, StageForm, WateringForm } from '../components/forms'
import {
  IconAlert,
  IconDrop,
  IconFlask,
  IconMore,
  IconNote,
  IconPlus,
  IconSprout,
} from '../components/icons'
import { PlantCard } from '../components/PlantCard'
import {
  BackLink,
  Button,
  Empty,
  ErrorText,
  RoundButton,
  SectionTitle,
  Sheet,
  Spinner,
  StagePill,
} from '../components/ui'
import { api } from '../lib/api'
import { SYSTEM_LABEL, dayOf, stageLabel } from '../lib/format'

type SheetKind = 'registrar' | 'riego' | 'nota' | 'tanque' | 'planta' | 'etapa' | 'opciones' | 'alertas'

const SHEET_TITLES: Record<SheetKind, string> = {
  registrar: 'Registrar',
  riego: 'Nuevo riego',
  nota: 'Nueva nota',
  tanque: 'Registro de tanque',
  planta: 'Nueva planta',
  etapa: 'Cambiar etapa del espacio',
  opciones: 'Opciones del espacio',
  alertas: 'Rangos y alertas',
}

export function SpacePage() {
  const spaceId = Number(useParams().spaceId)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [sheet, setSheet] = useState<SheetKind | null>(null)
  const close = () => setSheet(null)

  const space = useQuery({ queryKey: ['space', spaceId], queryFn: () => api.space(spaceId) })
  const activity = useQuery({
    queryKey: ['activity', spaceId],
    queryFn: () => api.activity(spaceId, undefined, 8),
  })
  const environment = useQuery({
    queryKey: ['environment', spaceId],
    queryFn: () => api.environment(spaceId),
  })

  const archive = useMutation({
    mutationFn: () => api.updateSpace(spaceId, { archived: true }),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      navigate('/')
    },
  })
  const remove = useMutation({
    mutationFn: () => api.deleteSpace(spaceId),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: ['space', spaceId] })
      await queryClient.invalidateQueries({ queryKey: ['spaces'] })
      navigate('/')
    },
  })

  if (space.isPending) return <Spinner />
  if (space.error) return <ErrorText error={space.error} />
  const s = space.data
  const plants = s.plants

  const actions: { kind: SheetKind; label: string; hint: string; icon: typeof IconDrop; disabled?: boolean }[] = [
    { kind: 'riego', label: 'Riego', hint: 'EC, pH, volumen', icon: IconDrop, disabled: plants.length === 0 },
    { kind: 'nota', label: 'Nota', hint: 'Observación y fotos', icon: IconNote },
    { kind: 'tanque', label: 'Tanque', hint: 'Solución nutritiva', icon: IconFlask },
    { kind: 'planta', label: 'Planta', hint: 'Agregar al espacio', icon: IconPlus },
  ]

  return (
    <>
      <header className="mb-6 flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <BackLink to="/" />
          <div>
            <h1 className="font-serif text-4xl leading-none">{s.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StagePill>{stageLabel(s.stage)}</StagePill>
              <span className="font-mono text-xs text-muted">
                Día {dayOf(s.stage_started_at)} · {SYSTEM_LABEL[s.system_type]}
              </span>
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {/* En escritorio, "Registrar" va en la cabecera; el botón flotante queda solo para el celular */}
          <Button className="max-lg:hidden" onClick={() => setSheet('registrar')}>
            <IconPlus width={16} height={16} /> Registrar
          </Button>
          <RoundButton label="Opciones del espacio" onClick={() => setSheet('opciones')}>
            <IconMore />
          </RoundButton>
        </div>
      </header>

      <ActiveAlerts spaceId={spaceId} />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)] lg:items-start">
        <div className="flex flex-col gap-8">
          <EnvironmentCard spaceId={spaceId} env={environment.data} />

          <section>
            <SectionTitle
              title="Plantas"
              aside={`${s.plant_count} planta${s.plant_count === 1 ? '' : 's'} · ${s.strain_count} variedad${s.strain_count === 1 ? '' : 'es'}`}
            />
            {plants.length === 0 ? (
              <Empty title="Sin plantas todavía">
                <Button className="mt-2" onClick={() => setSheet('planta')}>
                  Agregar planta
                </Button>
              </Empty>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1">
                {plants.map((p) => (
                  <PlantCard key={p.id} plant={p} />
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="lg:sticky lg:top-20">
          <SectionTitle title="Actividad reciente" />
          {activity.isPending ? <Spinner /> : <ActivityTimeline items={activity.data ?? []} />}
        </section>
      </div>

      {/* Botón flotante para registrar rápido desde el celular */}
      <button
        onClick={() => setSheet('registrar')}
        className="fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex h-14 items-center gap-2 rounded-full bg-forest px-6 text-white shadow-[0_12px_30px_-10px_rgba(20,32,26,0.7)] hover:bg-forest-2 lg:hidden"
      >
        <IconPlus /> Registrar
      </button>

      <Sheet open={sheet !== null} onClose={close} title={sheet ? SHEET_TITLES[sheet] : ''}>
        {sheet === 'registrar' && (
          <div className="grid grid-cols-2 gap-3">
            {actions.map((a) => (
              <button
                key={a.kind}
                disabled={a.disabled}
                onClick={() => setSheet(a.kind)}
                className="flex flex-col items-start gap-3 rounded-2xl border border-line bg-card p-4 text-left hover:bg-chip disabled:opacity-40"
              >
                <a.icon width={22} height={22} className="text-accent" />
                <span>
                  <span className="block font-medium">{a.label}</span>
                  <span className="text-xs text-muted">{a.hint}</span>
                </span>
              </button>
            ))}
          </div>
        )}
        {sheet === 'riego' && <WateringForm plants={plants} onDone={close} />}
        {sheet === 'nota' && <NoteForm spaceId={spaceId} plants={plants} onDone={close} />}
        {sheet === 'tanque' && <ReservoirForm spaceId={spaceId} onDone={close} />}
        {sheet === 'planta' && <PlantForm spaceId={spaceId} spaceStage={s.stage} onDone={close} />}
        {sheet === 'etapa' && (
          <StageForm target={{ kind: 'space', id: spaceId }} current={s.stage} onDone={close} />
        )}
        {sheet === 'alertas' && <AlertSettingsForm spaceId={spaceId} onDone={close} />}
        {sheet === 'opciones' && (
          <div className="flex flex-col gap-3">
            <Button variant="secondary" onClick={() => setSheet('etapa')}>
              <IconSprout width={16} height={16} /> Cambiar etapa
            </Button>
            <Button variant="secondary" onClick={() => setSheet('alertas')}>
              <IconAlert width={16} height={16} /> Rangos y alertas
            </Button>
            <Button variant="secondary" disabled={archive.isPending} onClick={() => archive.mutate()}>
              Archivar espacio
            </Button>
            <Button
              variant="danger"
              disabled={remove.isPending}
              onClick={() => {
                if (confirm(`¿Eliminar "${s.name}" y todo su registro? No se puede deshacer.`)) remove.mutate()
              }}
            >
              Eliminar espacio
            </Button>
            <ErrorText error={archive.error ?? remove.error} />
          </div>
        )}
      </Sheet>
    </>
  )
}
