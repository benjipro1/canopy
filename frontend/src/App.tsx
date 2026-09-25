import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { ApiError } from './lib/api'
import { LoginPage } from './pages/LoginPage'
import { SettingsPage } from './pages/SettingsPage'
import { SpacePage } from './pages/SpacePage'
import { SpacesPage } from './pages/SpacesPage'
import { Spinner } from './components/ui'

// Carga diferida: incluye la librería de gráficas
const PlantPage = lazy(() => import('./pages/PlantPage').then((m) => ({ default: m.PlantPage })))
const EnvironmentPage = lazy(() =>
  import('./pages/EnvironmentPage').then((m) => ({ default: m.EnvironmentPage })),
)

const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // Si la sesión expira en medio del uso, vuelve a pedir /auth/me -> el Layout redirige al login
    onError: (error, query) => {
      if (error instanceof ApiError && error.status === 401 && query.queryKey[0] !== 'me') {
        queryClient.invalidateQueries({ queryKey: ['me'] })
      }
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<Layout />}>
            <Route index element={<SpacesPage />} />
            <Route path="espacios/:spaceId" element={<SpacePage />} />
            <Route
              path="espacios/:spaceId/ambiente"
              element={
                <Suspense fallback={<Spinner />}>
                  <EnvironmentPage />
                </Suspense>
              }
            />
            <Route
              path="plantas/:plantId"
              element={
                <Suspense fallback={<Spinner />}>
                  <PlantPage />
                </Suspense>
              }
            />
            <Route path="ajustes" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
