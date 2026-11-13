"""Consultas y armado de respuestas compartidas entre routers."""

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Alert, AlertStatus, Device, Plant, Reading, Space, StageEvent, User, Watering
from app.schemas import (
    DeviceOut,
    EnvironmentSummary,
    PlantDetail,
    PlantSummary,
    ReadingOut,
    SpaceDetail,
    SpaceOut,
    StageEventOut,
    WateringOut,
)


def not_found(what: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, f"{what} no encontrado")


def get_space(db: Session, user: User, space_id: int) -> Space:
    space = db.get(Space, space_id)
    if space is None or space.owner_id != user.id:
        raise not_found("Espacio")
    return space


def get_plant(db: Session, user: User, plant_id: int) -> Plant:
    plant = db.get(Plant, plant_id)
    if plant is None or plant.owner_id != user.id:
        raise not_found("Planta")
    return plant


def current_stage_event(plant: Plant) -> StageEvent:
    return max(plant.stage_events, key=lambda e: e.started_at)


def plant_summary(plant: Plant) -> PlantSummary:
    current = current_stage_event(plant)
    last = plant.waterings[0] if plant.waterings else None
    return PlantSummary(
        id=plant.id,
        space_id=plant.space_id,
        number=plant.number,
        strain=plant.strain,
        phenotype=plant.phenotype,
        started_on=plant.started_on,
        active=plant.active,
        stage=current.stage,
        stage_started_at=current.started_at,
        last_watering=WateringOut.model_validate(last) if last else None,
    )


def plant_detail(plant: Plant) -> PlantDetail:
    return PlantDetail(
        **plant_summary(plant).model_dump(),
        space_name=plant.space.name,
        stage_history=[
            StageEventOut.model_validate(e)
            for e in sorted(plant.stage_events, key=lambda e: e.started_at)
        ],
    )


def environment_summaries(db: Session, space_ids: list[int]) -> dict[int, EnvironmentSummary]:
    """Última lectura y estado de nodos de varios espacios en dos consultas (sin N+1)."""
    # Subconsulta correlacionada: usa ix_readings_space_time para cada espacio en vez de
    # agrupar todo el historial.
    newest = select(func.max(Reading.time)).where(Reading.space_id == Space.id)
    last = select(Space.id, newest.scalar_subquery().label("t")).where(Space.id.in_(space_ids))
    last = last.subquery()
    readings = db.scalars(
        select(Reading).join(last, (Reading.space_id == last.c.id) & (Reading.time == last.c.t))
    )
    latest = {r.space_id: r for r in readings}
    online: dict[int, bool] = {}
    for device in db.scalars(select(Device).where(Device.space_id.in_(space_ids))):
        is_online = DeviceOut.from_device(device).online
        online[device.space_id] = online.get(device.space_id, False) or is_online
    return {
        sid: EnvironmentSummary(
            reading=ReadingOut.model_validate(latest[sid]) if sid in latest else None,
            sensor=None if sid not in online else "en_linea" if online[sid] else "sin_reportar",
        )
        for sid in space_ids
    }


def space_out(db: Session, space: Space, environment: EnvironmentSummary | None = None) -> SpaceOut:
    active = [p for p in space.plants if p.active]
    last_watering_at = db.scalar(
        select(func.max(Watering.at)).join(Plant).where(Plant.space_id == space.id)
    )
    return SpaceOut(
        id=space.id,
        name=space.name,
        system_type=space.system_type,
        stage=space.stage,
        stage_started_at=space.stage_started_at,
        archived=space.archived,
        plant_count=len(active),
        strain_count=len({p.strain.strip().lower() for p in active}),
        last_watering_at=last_watering_at,
        active_alerts=db.scalar(
            select(func.count(Alert.id)).where(
                Alert.space_id == space.id, Alert.status == AlertStatus.activa
            )
        ),
        watering_reminder_hours=space.watering_reminder_hours,
        environment=environment or environment_summaries(db, [space.id])[space.id],
    )


def space_detail(db: Session, space: Space) -> SpaceDetail:
    return SpaceDetail(
        **space_out(db, space).model_dump(),
        plants=[plant_summary(p) for p in space.plants if p.active],
    )
