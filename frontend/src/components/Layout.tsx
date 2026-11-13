import { useQuery } from '@tanstack/react-query'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router'
import { ApiError, api } from '../lib/api'
import { useLiveUpdates } from '../lib/live'
import { CanopyMark } from './icons'
import { ErrorText, Spinner } from './ui'

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 font-serif text-[22px] font-normal tracking-[-0.02em]">
      <CanopyMark className="text-brand" />
      Canopy
    </Link>
  )
}

const navClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3.5 py-1.5 text-sm transition-colors ${
    isActive ? 'bg-ink text-paper' : 'text-ink-2 hover:bg-chip'
  }`

/** Protege las rutas: si no hay sesión, manda al login. */
export function Layout() {
  const location = useLocation()
  const me = useQuery({ queryKey: ['me'], queryFn: api.me, retry: false })
  useLiveUpdates(!!me.data)

  if (me.isPending) return <Spinner />
  if (me.error instanceof ApiError && me.error.status === 401) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (me.error) {
    return (
      <main className="mx-auto max-w-md px-4 py-16">
        <ErrorText error={`No se pudo conectar con el servidor. ${me.error.message}`} />
      </main>
    )
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-line/70 bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Brand />
          <nav className="flex gap-1">
            {/* Espacio, planta y ambiente cuelgan de "Espacios": activo en todo lo que no es Ajustes */}
            <NavLink to="/" className={() => navClass({ isActive: !location.pathname.startsWith('/ajustes') })}>
              Espacios
            </NavLink>
            <NavLink to="/ajustes" className={navClass}>
              Ajustes
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
