import type {
  ActivityItem,
  Alert,
  AlertRule,
  AlertSettings,
  Notifications,
  Device,
  EnvRange,
  Environment,
  Series,
  Note,
  PlantDetail,
  PlantSummary,
  ReservoirKind,
  ReservoirLog,
  Space,
  SpaceDetail,
  Stage,
  SystemType,
  User,
  Watering,
} from './types'

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function detailMessage(body: unknown, fallback: string): string {
  const detail = (body as { detail?: unknown } | null)?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { loc?: unknown[]; msg?: string }
    const field = first.loc?.at(-1)
    return field ? `${String(field)}: ${first.msg}` : (first.msg ?? fallback)
  }
  return fallback
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const res = await fetch(`/api${path}`, { ...init, headers, credentials: 'same-origin' })
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(res.status, detailMessage(body, `Error ${res.status}`))
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
})

// --- Tipos de entrada ---
export interface SpaceInput {
  name: string
  system_type: SystemType
  stage: Stage
}
export interface PlantInput {
  strain: string
  phenotype?: string | null
  started_on?: string
  stage?: Stage
  stage_started_at?: string
}
export interface WateringInput {
  at?: string
  volume_ml?: number | null
  ec_in?: number | null
  ec_runoff?: number | null
  ph_in?: number | null
  ph_runoff?: number | null
  note?: string | null
}
export interface ReservoirInput {
  at?: string
  kind: ReservoirKind
  ec?: number | null
  ph?: number | null
  water_temp?: number | null
  volume_l?: number | null
  nutrients?: { name: string; dose: string | null }[] | null
  note?: string | null
}
export interface StageInput {
  stage: Stage
  at?: string
  apply_to_plants?: boolean
}

export const api = {
  login: (email: string, password: string) =>
    request<User>('/auth/login', json('POST', { email, password })),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  me: () => request<User>('/auth/me'),

  spaces: () => request<Space[]>('/spaces'),
  space: (id: number) => request<SpaceDetail>(`/spaces/${id}`),
  createSpace: (body: SpaceInput) => request<SpaceDetail>('/spaces', json('POST', body)),
  updateSpace: (id: number, body: Partial<SpaceInput> & { archived?: boolean }) =>
    request<SpaceDetail>(`/spaces/${id}`, json('PATCH', body)),
  deleteSpace: (id: number) => request<void>(`/spaces/${id}`, { method: 'DELETE' }),
  changeSpaceStage: (id: number, body: StageInput) =>
    request<SpaceDetail>(`/spaces/${id}/stage`, json('POST', body)),
  activity: (spaceId: number, plantId?: number, limit = 20) => {
    const q = new URLSearchParams({ limit: String(limit) })
    if (plantId) q.set('plant_id', String(plantId))
    return request<ActivityItem[]>(`/spaces/${spaceId}/activity?${q}`)
  },

  createPlant: (spaceId: number, body: PlantInput) =>
    request<PlantSummary>(`/spaces/${spaceId}/plants`, json('POST', body)),
  plant: (id: number) => request<PlantDetail>(`/plants/${id}`),
  updatePlant: (id: number, body: Partial<PlantInput> & { active?: boolean }) =>
    request<PlantDetail>(`/plants/${id}`, json('PATCH', body)),
  deletePlant: (id: number) => request<void>(`/plants/${id}`, { method: 'DELETE' }),
  changePlantStage: (id: number, body: StageInput) =>
    request<PlantDetail>(`/plants/${id}/stage`, json('POST', body)),

  waterings: (plantId: number) => request<Watering[]>(`/plants/${plantId}/waterings`),
  createWatering: (plantId: number, body: WateringInput) =>
    request<Watering>(`/plants/${plantId}/waterings`, json('POST', body)),
  deleteWatering: (id: number) => request<void>(`/waterings/${id}`, { method: 'DELETE' }),

  notes: (spaceId: number, plantId?: number) =>
    request<Note[]>(`/spaces/${spaceId}/notes${plantId ? `?plant_id=${plantId}` : ''}`),
  createNote: (form: FormData) => request<Note>('/notes', { method: 'POST', body: form }),
  deleteNote: (id: number) => request<void>(`/notes/${id}`, { method: 'DELETE' }),

  reservoir: (spaceId: number) => request<ReservoirLog[]>(`/spaces/${spaceId}/reservoir`),
  createReservoir: (spaceId: number, body: ReservoirInput) =>
    request<ReservoirLog>(`/spaces/${spaceId}/reservoir`, json('POST', body)),
  deleteReservoir: (id: number) => request<void>(`/reservoir/${id}`, { method: 'DELETE' }),

  environment: (spaceId: number) => request<Environment>(`/spaces/${spaceId}/environment`),
  readings: (spaceId: number, range: EnvRange) =>
    request<Series>(`/spaces/${spaceId}/readings?range=${range}`),
  devices: () => request<Device[]>('/devices'),
  updateDevice: (id: number, body: { name?: string | null; space_id?: number | null }) =>
    request<Device>(`/devices/${id}`, json('PATCH', body)),
  deleteDevice: (id: number) => request<void>(`/devices/${id}`, { method: 'DELETE' }),

  alertSettings: (spaceId: number) => request<AlertSettings>(`/spaces/${spaceId}/alert-settings`),
  saveAlertSettings: (spaceId: number, body: { rules: AlertRule[]; watering_reminder_hours: number | null }) =>
    request<AlertSettings>(`/spaces/${spaceId}/alert-settings`, json('PUT', body)),
  alerts: (params: { spaceId?: number; active?: boolean; limit?: number } = {}) => {
    const q = new URLSearchParams()
    if (params.spaceId) q.set('space_id', String(params.spaceId))
    if (params.active) q.set('active', 'true')
    if (params.limit) q.set('limit', String(params.limit))
    return request<Alert[]>(`/alerts?${q}`)
  },

  notifications: () => request<Notifications>('/notifications'),
  updateNotifications: (body: { summary_hour?: number | null; timezone?: string }) =>
    request<Notifications>('/notifications', json('PATCH', body)),
  telegramLink: () =>
    request<{ code: string; url: string | null }>('/notifications/telegram/link', { method: 'POST' }),
  unlinkTelegram: () => request<void>('/notifications/telegram', { method: 'DELETE' }),
  testNotification: () => request<void>('/notifications/test', { method: 'POST' }),
}
