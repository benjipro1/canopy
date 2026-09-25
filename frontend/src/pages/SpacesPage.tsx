import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { SpaceForm } from '../components/forms'
import { IconAlert, IconArrowUpRight, IconPlus } from '../components/icons'
import { Button, Empty, ErrorText, Sheet, Spinner, StagePill } from '../components/ui'
import { api } from '../lib/api'
import { SYSTEM_LABEL, dayOf, stageLabel, timeAgo } from '../lib/format'

export function SpacesPage() {
  const navigate = useNavigate()
  const [creating, setCreating] = useState(false)
  const spaces = useQuery({ queryKey: ['spaces'], queryFn: api.spaces })

  return (
    <>
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="label">Tus espacios</p>
          <h1 className="mt-1 font-serif text-4xl">Espacios</h1>
        </div>
        <Button onClick={() => setCreating(true)} className="px-4">
          <IconPlus width={16} height={16} /> Nuevo
        </Button>
      </div>

      {spaces.isPending && <Spinner />}
      <ErrorText error={spaces.error} />

      {spaces.data?.length === 0 && (
        <Empty title="Todavía no tienes espacios">
          Crea tu primera carpa o sala para empezar a registrar.
          <div className="mt-4">
            <Button onClick={() => setCreating(true)}>Crear espacio</Button>
          </div>
        </Empty>
      )}

      <ul className="grid gap-4 sm:grid-cols-2">
        {spaces.data?.map((space) => (
          <li key={space.id}>
            <Link
              to={`/espacios/${space.id}`}
              className="group block rounded-3xl border border-line bg-card p-5 transition-colors hover:border-ink/20"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl">{space.name}</h2>
                  <p className="mt-1 font-mono text-xs text-muted">
                    {SYSTEM_LABEL[space.system_type]} · Día {dayOf(space.stage_started_at)} de etapa
                  </p>
                </div>
                <span className="flex items-center gap-2">
                  {space.active_alerts > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-warn/12 px-2 py-0.5 font-mono text-xs text-warn">
                      <IconAlert width={12} height={12} />
                      {space.active_alerts}
                      <span className="sr-only"> alertas activas</span>
                    </span>
                  )}
                  <IconArrowUpRight className="text-muted group-hover:text-accent" />
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <StagePill>{stageLabel(space.stage)}</StagePill>
                <span className="font-mono text-xs text-muted">
                  {space.plant_count} planta{space.plant_count === 1 ? '' : 's'} · {space.strain_count}{' '}
                  variedad{space.strain_count === 1 ? '' : 'es'}
                </span>
              </div>
              <p className="mt-4 border-t border-line pt-3 text-sm text-ink-2">
                Último riego · {space.last_watering_at ? timeAgo(space.last_watering_at) : 'sin registros'}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <Sheet open={creating} onClose={() => setCreating(false)} title="Nuevo espacio">
        <SpaceForm onDone={(id) => navigate(`/espacios/${id}`)} />
      </Sheet>
    </>
  )
}
