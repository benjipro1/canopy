export type Stage = 'germinacion' | 'plantula' | 'vegetativa' | 'floracion' | 'secado' | 'finalizada'
export type SystemType = 'sustrato' | 'hidro'
export type ReservoirKind = 'cambio' | 'ajuste' | 'lectura'

export interface User {
  id: number
  email: string
}

export interface Watering {
  id: number
  plant_id: number
  at: string
  volume_ml: number | null
  ec_in: number | null
  ec_runoff: number | null
  ph_in: number | null
  ph_runoff: number | null
  note: string | null
}

export interface PlantSummary {
  id: number
  space_id: number
  number: number
  strain: string
  phenotype: string | null
  started_on: string
  active: boolean
  stage: Stage
  stage_started_at: string
  last_watering: Watering | null
}

export interface StageEvent {
  id: number
  stage: Stage
  started_at: string
}

export interface PlantDetail extends PlantSummary {
  space_name: string
  stage_history: StageEvent[]
}

export interface Space {
  id: number
  name: string
  system_type: SystemType
  stage: Stage
  stage_started_at: string
  archived: boolean
  plant_count: number
  strain_count: number
  last_watering_at: string | null
  active_alerts: number
  watering_reminder_hours: number | null
}

export interface SpaceDetail extends Space {
  plants: PlantSummary[]
}

export interface Note {
  id: number
  space_id: number
  plant_id: number | null
  text: string
  at: string
  photos: { id: number; url: string }[]
}

export interface Nutrient {
  name: string
  dose: string | null
}

export interface ReservoirLog {
  id: number
  space_id: number
  at: string
  kind: ReservoirKind
  ec: number | null
  ph: number | null
  water_temp: number | null
  volume_l: number | null
  nutrients: Nutrient[] | null
  note: string | null
}

export interface ActivityItem {
  kind: 'riego' | 'nota' | 'tanque' | 'etapa' | 'alerta'
  id: number
  at: string
  plant_id: number | null
  plant_number: number | null
  data: Record<string, unknown>
}

export interface Reading {
  time: string
  temp: number | null
  rh: number | null
  lux: number | null
  vpd: number | null
}

export interface Device {
  id: number
  device_id: string
  name: string | null
  firmware: string | null
  space_id: number | null
  claimed: boolean
  online: boolean
  last_seen: string | null
}

export type MetricKey = 'temp' | 'rh' | 'vpd' | 'lux'

export interface Range {
  min: number | null
  max: number | null
}

export interface Environment {
  reading: Reading | null
  devices: Device[]
  ranges: Partial<Record<MetricKey, Range>>
}

export type EnvRange = '24h' | '7d' | '30d' | 'ciclo'

export interface Series {
  range: EnvRange
  since: string
  bucket_seconds: number
  points: (Omit<Reading, 'time'> & { t: string })[]
}

export type LiveEvent =
  | { type: 'reading'; space_id: number | null; reading: Reading; device: Device }
  | { type: 'device'; space_id: number | null; device: Device }
  | { type: 'alert'; space_id: number }
  | { type: 'notifications' }

export interface AlertRule {
  metric: MetricKey
  stage: Stage | null
  min: number | null
  max: number | null
}

export interface AlertSettings {
  rules: (AlertRule & { id: number })[]
  watering_reminder_hours: number | null
  current: Partial<Record<MetricKey, Range>>
}

export interface Alert {
  id: number
  space_id: number
  kind: 'rango' | 'offline' | 'riego'
  status: 'activa' | 'resuelta'
  metric: MetricKey | null
  direction: 'alta' | 'baja' | null
  value: number | null
  peak: number | null
  threshold: number | null
  plant_id: number | null
  started_at: string
  confirmed_at: string | null
  ended_at: string | null
  title: string
  detail: string
}

export interface Notifications {
  telegram_configured: boolean
  bot_username: string | null
  linked: boolean
  summary_hour: number | null
  timezone: string
}
