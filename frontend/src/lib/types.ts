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
  kind: 'riego' | 'nota' | 'tanque' | 'etapa'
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

export interface Environment {
  reading: Reading | null
  devices: Device[]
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
