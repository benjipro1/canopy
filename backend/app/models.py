"""Modelo de dominio de la bitácora.

Todas las entidades de dominio llevan `owner_id` para soportar varios usuarios en el futuro.
"""

from datetime import date, datetime
from enum import StrEnum

from sqlalchemy import JSON, Boolean, Date, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base, UTCDateTime, utcnow


class Stage(StrEnum):
    germinacion = "germinacion"
    plantula = "plantula"
    vegetativa = "vegetativa"
    floracion = "floracion"
    secado = "secado"
    finalizada = "finalizada"


class SystemType(StrEnum):
    sustrato = "sustrato"
    hidro = "hidro"


class ReservoirKind(StrEnum):
    cambio = "cambio"
    ajuste = "ajuste"
    lectura = "lectura"


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    telegram_chat_id: Mapped[str | None] = mapped_column(String(64))
    timezone: Mapped[str] = mapped_column(String(64), default="UTC")
    summary_hour: Mapped[int | None] = mapped_column(Integer)  # hora local del resumen diario
    last_summary_on: Mapped[date | None] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class Space(Base):
    __tablename__ = "spaces"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(120))
    system_type: Mapped[str] = mapped_column(String(20), default=SystemType.sustrato)
    stage: Mapped[str] = mapped_column(String(20), default=Stage.vegetativa)
    stage_started_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    archived: Mapped[bool] = mapped_column(Boolean, default=False)
    # Avisar si una planta pasa más de estas horas sin riego (None = sin recordatorio)
    watering_reminder_hours: Mapped[int | None] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    plants: Mapped[list["Plant"]] = relationship(
        back_populates="space", cascade="all, delete-orphan", order_by="Plant.number"
    )


class Plant(Base):
    __tablename__ = "plants"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id", ondelete="CASCADE"), index=True)
    number: Mapped[int] = mapped_column(Integer)
    strain: Mapped[str] = mapped_column(String(120))
    phenotype: Mapped[str | None] = mapped_column(String(40))
    started_on: Mapped[date] = mapped_column(Date)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    space: Mapped[Space] = relationship(back_populates="plants")
    stage_events: Mapped[list["StageEvent"]] = relationship(
        back_populates="plant", cascade="all, delete-orphan", order_by="StageEvent.started_at"
    )
    waterings: Mapped[list["Watering"]] = relationship(
        back_populates="plant", cascade="all, delete-orphan", order_by="Watering.at.desc()"
    )


class StageEvent(Base):
    __tablename__ = "stage_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    plant_id: Mapped[int] = mapped_column(ForeignKey("plants.id", ondelete="CASCADE"), index=True)
    stage: Mapped[str] = mapped_column(String(20))
    started_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    plant: Mapped[Plant] = relationship(back_populates="stage_events")


class Watering(Base):
    __tablename__ = "waterings"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    plant_id: Mapped[int] = mapped_column(ForeignKey("plants.id", ondelete="CASCADE"), index=True)
    at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, index=True)
    volume_ml: Mapped[float | None] = mapped_column(Float)
    ec_in: Mapped[float | None] = mapped_column(Float)
    ec_runoff: Mapped[float | None] = mapped_column(Float)
    ph_in: Mapped[float | None] = mapped_column(Float)
    ph_runoff: Mapped[float | None] = mapped_column(Float)
    note: Mapped[str | None] = mapped_column(Text)

    plant: Mapped[Plant] = relationship(back_populates="waterings")


class Note(Base):
    __tablename__ = "notes"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id", ondelete="CASCADE"), index=True)
    plant_id: Mapped[int | None] = mapped_column(
        ForeignKey("plants.id", ondelete="CASCADE"), index=True
    )
    text: Mapped[str] = mapped_column(Text)
    at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, index=True)

    photos: Mapped[list["Photo"]] = relationship(
        back_populates="note", cascade="all, delete-orphan", order_by="Photo.id"
    )


class Photo(Base):
    __tablename__ = "photos"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    note_id: Mapped[int] = mapped_column(ForeignKey("notes.id", ondelete="CASCADE"), index=True)
    filename: Mapped[str] = mapped_column(String(80), unique=True)
    content_type: Mapped[str] = mapped_column(String(40))
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)

    note: Mapped[Note] = relationship(back_populates="photos")


class ReservoirLog(Base):
    __tablename__ = "reservoir_logs"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id", ondelete="CASCADE"), index=True)
    at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow, index=True)
    kind: Mapped[str] = mapped_column(String(20), default=ReservoirKind.lectura)
    ec: Mapped[float | None] = mapped_column(Float)
    ph: Mapped[float | None] = mapped_column(Float)
    water_temp: Mapped[float | None] = mapped_column(Float)
    volume_l: Mapped[float | None] = mapped_column(Float)
    # [{"name": "Grow A", "dose": "2 ml/L"}, ...]
    nutrients: Mapped[list | None] = mapped_column(JSON)
    note: Mapped[str | None] = mapped_column(Text)


class Device(Base):
    """Un nodo ESP32. Se registra solo al publicar por primera vez y queda "sin asignar"
    (sin dueño ni espacio) hasta que el usuario lo vincula desde Ajustes."""

    __tablename__ = "devices"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    space_id: Mapped[int | None] = mapped_column(
        ForeignKey("spaces.id", ondelete="SET NULL"), index=True
    )
    device_id: Mapped[str] = mapped_column(String(64), unique=True)  # el de los tópicos MQTT
    name: Mapped[str | None] = mapped_column(String(120))
    firmware: Mapped[str | None] = mapped_column(String(40))
    status: Mapped[str | None] = mapped_column(String(20))  # online | offline (LWT)
    last_seen: Mapped[datetime | None] = mapped_column(UTCDateTime)
    created_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)


class Reading(Base):
    """Lectura de ambiente. En Postgres es una hypertable de TimescaleDB."""

    __tablename__ = "readings"

    device_pk: Mapped[int] = mapped_column(
        ForeignKey("devices.id", ondelete="CASCADE"), primary_key=True
    )
    time: Mapped[datetime] = mapped_column(UTCDateTime, primary_key=True)
    # Espacio al que estaba asignado el nodo en ese momento
    space_id: Mapped[int | None] = mapped_column(ForeignKey("spaces.id", ondelete="CASCADE"))
    temp: Mapped[float | None] = mapped_column(Float)
    rh: Mapped[float | None] = mapped_column(Float)
    lux: Mapped[float | None] = mapped_column(Float)
    vpd: Mapped[float | None] = mapped_column(Float)

    __table_args__ = (Index("ix_readings_space_time", "space_id", "time"),)


class Metric(StrEnum):
    temp = "temp"
    rh = "rh"
    vpd = "vpd"
    lux = "lux"


class AlertKind(StrEnum):
    rango = "rango"
    offline = "offline"
    riego = "riego"


class AlertStatus(StrEnum):
    pendiente = "pendiente"  # fuera de rango, esperando confirmarse (evita avisar por un pico)
    activa = "activa"
    resuelta = "resuelta"


class AlertRule(Base):
    """Rango aceptable de una métrica en un espacio. Con `stage`, aplica solo en esa etapa
    y tiene prioridad sobre la regla general (stage = None) de la misma métrica."""

    __tablename__ = "alert_rules"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id", ondelete="CASCADE"), index=True)
    metric: Mapped[str] = mapped_column(String(10))
    stage: Mapped[str | None] = mapped_column(String(20))
    min: Mapped[float | None] = mapped_column(Float)
    max: Mapped[float | None] = mapped_column(Float)


class Alert(Base):
    __tablename__ = "alerts"

    id: Mapped[int] = mapped_column(primary_key=True)
    owner_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    space_id: Mapped[int] = mapped_column(ForeignKey("spaces.id", ondelete="CASCADE"))
    kind: Mapped[str] = mapped_column(String(20))
    status: Mapped[str] = mapped_column(String(20), default=AlertStatus.pendiente)
    metric: Mapped[str | None] = mapped_column(String(10))
    direction: Mapped[str | None] = mapped_column(String(10))  # alta | baja
    threshold: Mapped[float | None] = mapped_column(Float)
    value: Mapped[float | None] = mapped_column(Float)  # último valor
    peak: Mapped[float | None] = mapped_column(Float)  # valor más extremo
    plant_id: Mapped[int | None] = mapped_column(ForeignKey("plants.id", ondelete="CASCADE"))
    device_pk: Mapped[int | None] = mapped_column(ForeignKey("devices.id", ondelete="CASCADE"))
    started_at: Mapped[datetime] = mapped_column(UTCDateTime, default=utcnow)
    confirmed_at: Mapped[datetime | None] = mapped_column(UTCDateTime)
    recovering_since: Mapped[datetime | None] = mapped_column(UTCDateTime)
    ended_at: Mapped[datetime | None] = mapped_column(UTCDateTime)

    __table_args__ = (Index("ix_alerts_space_status", "space_id", "status"),)
