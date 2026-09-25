import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { DevicesSection } from '../components/DevicesSection'
import { NotificationsSection } from '../components/NotificationsSection'
import { Button, SectionTitle } from '../components/ui'
import { api } from '../lib/api'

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

      <NotificationsSection />
    </>
  )
}
