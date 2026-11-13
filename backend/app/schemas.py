from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.config import get_settings
from app.db import utcnow
from app.models import AlertKind, AlertStatus, Device, Metric, ReservoirKind, Stage, SystemType

EC = Field(default=None, ge=0, le=20)  # mS/cm
PH = Field(default=None, ge=0, le=14)


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --- Auth ---
class LoginIn(BaseModel):
    email: str = Field(max_length=255)
    password: str = Field(max_length=200)


class UserOut(ORM):
    id: int
    email: str


class TokenOut(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int  # segundos


# --- Espacios ---
class SpaceIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    system_type: SystemType = SystemType.sustrato
    stage: Stage = Stage.vegetativa


class SpaceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    system_type: SystemType | None = None
    archived: bool | None = None


class StageChange(BaseModel):
    stage: Stage
    at: datetime | None = None
    apply_to_plants: bool = False


class SpaceOut(ORM):
    id: int
    name: str
    system_type: SystemType
    stage: Stage
    stage_started_at: datetime
    archived: bool
    plant_count: int = 0
    strain_count: int = 0
    last_watering_at: datetime | None = None
    active_alerts: int = 0
    watering_reminder_hours: int | None = None
    environment: "EnvironmentSummary"


# --- Riegos ---
class WateringIn(BaseModel):
    at: datetime | None = None
    volume_ml: float | None = Field(default=None, ge=0)
    ec_in: float | None = EC
    ec_runoff: float | None = EC
    ph_in: float | None = PH
    ph_runoff: float | None = PH
    note: str | None = None


class WateringOut(ORM):
    id: int
    plant_id: int
    at: datetime
    volume_ml: float | None
    ec_in: float | None
    ec_runoff: float | None
    ph_in: float | None
    ph_runoff: float | None
    note: str | None


# --- Plantas ---
class PlantIn(BaseModel):
    strain: str = Field(min_length=1, max_length=120)
    phenotype: str | None = Field(default=None, max_length=40)
    started_on: date | None = None
    stage: Stage | None = None  # por defecto, la etapa del espacio
    stage_started_at: datetime | None = None  # por defecto, ahora


class PlantUpdate(BaseModel):
    strain: str | None = Field(default=None, min_length=1, max_length=120)
    phenotype: str | None = Field(default=None, max_length=40)
    started_on: date | None = None
    active: bool | None = None


class StageEventOut(ORM):
    id: int
    stage: Stage
    started_at: datetime


class PlantSummary(ORM):
    id: int
    space_id: int
    number: int
    strain: str
    phenotype: str | None
    started_on: date
    active: bool
    stage: Stage
    stage_started_at: datetime
    last_watering: WateringOut | None = None


class PlantDetail(PlantSummary):
    space_name: str
    stage_history: list[StageEventOut]


class SpaceDetail(SpaceOut):
    plants: list[PlantSummary]


# --- Notas y fotos ---
class PhotoOut(ORM):
    id: int
    url: str


class NoteOut(ORM):
    id: int
    space_id: int
    plant_id: int | None
    text: str
    at: datetime
    photos: list[PhotoOut]


# --- Tanque ---
class Nutrient(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    dose: str | None = Field(default=None, max_length=40)


class ReservoirIn(BaseModel):
    at: datetime | None = None
    kind: ReservoirKind = ReservoirKind.lectura
    ec: float | None = EC
    ph: float | None = PH
    water_temp: float | None = Field(default=None, ge=-5, le=50)
    volume_l: float | None = Field(default=None, ge=0)
    nutrients: list[Nutrient] | None = None
    note: str | None = None


class ReservoirOut(ORM):
    id: int
    space_id: int
    at: datetime
    kind: ReservoirKind
    ec: float | None
    ph: float | None
    water_temp: float | None
    volume_l: float | None
    nutrients: list[Nutrient] | None
    note: str | None


# --- Actividad ---
class ActivityItem(BaseModel):
    kind: Literal["riego", "nota", "tanque", "etapa", "alerta"]
    id: int
    at: datetime
    plant_id: int | None = None
    plant_number: int | None = None
    data: dict[str, Any]


# --- Ambiente ---
class ReadingOut(ORM):
    time: datetime
    temp: float | None
    rh: float | None
    lux: float | None
    vpd: float | None


class EnvironmentSummary(BaseModel):
    """Resumen para la lista de espacios: última lectura y estado de los nodos."""

    reading: ReadingOut | None = None
    sensor: Literal["en_linea", "sin_reportar"] | None = None  # None: sin nodos asignados


class DeviceOut(ORM):
    id: int
    device_id: str
    name: str | None
    firmware: str | None
    space_id: int | None
    claimed: bool
    online: bool
    last_seen: datetime | None

    @classmethod
    def from_device(cls, device: Device) -> "DeviceOut":
        recent = device.last_seen is not None and (
            (utcnow() - device.last_seen).total_seconds() <= get_settings().device_offline_after_s
        )
        return cls(
            id=device.id,
            device_id=device.device_id,
            name=device.name,
            firmware=device.firmware,
            space_id=device.space_id,
            claimed=device.owner_id is not None,
            online=recent and device.status != "offline",
            last_seen=device.last_seen,
        )


class DeviceUpdate(BaseModel):
    name: str | None = Field(default=None, max_length=120)
    space_id: int | None = None


class EnvironmentOut(BaseModel):
    reading: ReadingOut | None
    devices: list[DeviceOut]
    ranges: dict[str, "RangeOut"] = {}


class SeriesPoint(BaseModel):
    t: datetime
    temp: float | None
    rh: float | None
    lux: float | None
    vpd: float | None


class SeriesOut(BaseModel):
    range: str
    since: datetime
    bucket_seconds: int
    points: list[SeriesPoint]


# --- Alertas ---
class RangeOut(BaseModel):
    min: float | None
    max: float | None


class AlertRuleIn(BaseModel):
    metric: Metric
    stage: Stage | None = None
    min: float | None = None
    max: float | None = None

    @model_validator(mode="after")
    def check_range(self):
        if self.min is None and self.max is None:
            raise ValueError("Define al menos un mínimo o un máximo")
        if self.min is not None and self.max is not None and self.min >= self.max:
            raise ValueError("El mínimo debe ser menor que el máximo")
        return self


class AlertRuleOut(ORM):
    id: int
    metric: Metric
    stage: Stage | None
    min: float | None
    max: float | None


class AlertSettingsIn(BaseModel):
    rules: list[AlertRuleIn]
    watering_reminder_hours: int | None = Field(default=None, ge=1, le=720)


class AlertSettingsOut(BaseModel):
    rules: list[AlertRuleOut]
    watering_reminder_hours: int | None
    current: dict[str, RangeOut]  # rango vigente según la etapa actual del espacio


class AlertOut(BaseModel):
    id: int
    space_id: int
    kind: AlertKind
    status: AlertStatus
    metric: Metric | None
    direction: str | None
    value: float | None
    peak: float | None
    threshold: float | None
    plant_id: int | None
    started_at: datetime
    confirmed_at: datetime | None
    ended_at: datetime | None
    title: str
    detail: str


# --- Notificaciones ---
class NotificationsOut(BaseModel):
    telegram_configured: bool
    bot_username: str | None
    linked: bool
    summary_hour: int | None
    timezone: str


class NotificationsUpdate(BaseModel):
    summary_hour: int | None = Field(default=None, ge=0, le=23)
    timezone: str | None = Field(default=None, max_length=64)


class TelegramLinkOut(BaseModel):
    code: str
    url: str | None


EnvironmentOut.model_rebuild()
SpaceOut.model_rebuild()
SpaceDetail.model_rebuild()
