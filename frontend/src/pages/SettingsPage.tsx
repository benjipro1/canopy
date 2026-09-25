import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { DevicesSection } from '../components/DevicesSection'
import { Button, SectionTitle } from '../components/ui'
import { api } from '../lib/api'

const UPCOMING = [
  {
    title: 'Rangos de alerta',
    body: 'Mínimos y máximos por espacio, y VPD por etapa.',
    phase: 'F3',
  },
  {
    title: 'Telegram',
    body: 'Alertas fuera de rango, sensor desconectado, recordatorio de riego y resumen diario.',
    phase: 'F3',
  },
]

export function SettingsPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me })
  const logout = useMutation({
    mutationFn: api.logout,
    onSuccess: () => {
      queryClient.clear()
      navigate('/login', { replace: true })
    },
  })

  return (
    <>
      <p className="label">Configuración</p>
      <h1 className="mt-1 mb-8 font-serif text-4xl">Ajustes</h1>

      <section className="mb-10">
        <SectionTitle title="Cuenta" />
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-card p-5">
          <span className="font-mono text-sm">{me.data?.email}</span>
          <Button variant="secondary" onClick={() => logout.mutate()} disabled={logout.isPending}>
            Cerrar sesión
          </Button>
        </div>
      </section>

      <DevicesSection />

      <section>
        <SectionTitle title="Próximamente" />
        <ul className="grid gap-3 sm:grid-cols-2">
          {UPCOMING.map((item) => (
            <li key={item.title} className="rounded-3xl border border-dashed border-line p-5">
              <span className="font-mono text-[11px] tracking-[0.14em] text-muted uppercase">
                Fase {item.phase.slice(1)}
              </span>
              <p className="mt-2 font-serif text-xl">{item.title}</p>
              <p className="mt-1 text-sm text-ink-2">{item.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
