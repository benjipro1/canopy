from datetime import date

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.alerts import describe
from app.db import get_db, utcnow
from app.models import Alert, AlertStatus, Note, Plant, ReservoirLog, Space, StageEvent, User, Watering
from app.schemas import (
    ActivityItem,
    PlantIn,
    PlantSummary,
    SpaceDetail,
    SpaceIn,
    SpaceOut,
    SpaceUpdate,
    StageChange,
)
from app.security import current_user
from app.services import (
    current_stage_event,
    environment_summaries,
    get_space,
    plant_summary,
    space_detail,
    space_out,
)

router = APIRouter(prefix="/spaces", tags=["espacios"])


@router.get("", response_model=list[SpaceOut])
def list_spaces(
    include_archived: bool = False,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    query = select(Space).where(Space.owner_id == user.id).order_by(Space.created_at)
    if not include_archived:
        query = query.where(Space.archived.is_(False))
    spaces = list(db.scalars(query))
    environments = environment_summaries(db, [s.id for s in spaces])
    return [space_out(db, s, environments[s.id]) for s in spaces]


@router.post("", response_model=SpaceDetail, status_code=status.HTTP_201_CREATED)
def create_space(body: SpaceIn, db: Session = Depends(get_db), user: User = Depends(current_user)):
    space = Space(owner_id=user.id, **body.model_dump())
    db.add(space)
    db.commit()
    return space_detail(db, space)


@router.get("/{space_id}", response_model=SpaceDetail)
def read_space(space_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    return space_detail(db, get_space(db, user, space_id))


@router.patch("/{space_id}", response_model=SpaceDetail)
def update_space(
    space_id: int,
    body: SpaceUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    space = get_space(db, user, space_id)
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(space, key, value)
    db.commit()
    return space_detail(db, space)


@router.delete("/{space_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_space(space_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    db.delete(get_space(db, user, space_id))
    db.commit()


@router.post("/{space_id}/stage", response_model=SpaceDetail)
def change_space_stage(
    space_id: int,
    body: StageChange,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    space = get_space(db, user, space_id)
    at = body.at or utcnow()
    space.stage = body.stage
    space.stage_started_at = at
    if body.apply_to_plants:
        for plant in space.plants:
            if plant.active and current_stage_event(plant).stage != body.stage:
                plant.stage_events.append(
                    StageEvent(owner_id=user.id, stage=body.stage, started_at=at)
                )
    db.commit()
    return space_detail(db, space)


@router.post("/{space_id}/plants", response_model=PlantSummary, status_code=status.HTTP_201_CREATED)
def create_plant(
    space_id: int,
    body: PlantIn,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    space = get_space(db, user, space_id)
    next_number = (
        db.scalar(select(func.max(Plant.number)).where(Plant.space_id == space.id)) or 0
    ) + 1
    plant = Plant(
        owner_id=user.id,
        space_id=space.id,
        number=next_number,
        strain=body.strain.strip(),
        phenotype=body.phenotype,
        started_on=body.started_on or date.today(),
    )
    plant.stage_events.append(
        StageEvent(
            owner_id=user.id,
            stage=body.stage or space.stage,
            started_at=body.stage_started_at or utcnow(),
        )
    )
    db.add(plant)
    db.commit()
    return plant_summary(plant)


@router.get("/{space_id}/activity", response_model=list[ActivityItem])
def space_activity(
    space_id: int,
    plant_id: int | None = None,
    limit: int = Query(default=20, ge=1, le=200),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    """Línea de tiempo del espacio: riegos, notas, tanque, cambios de etapa y alertas."""
    space = get_space(db, user, space_id)
    numbers = {p.id: p.number for p in space.plants}
    items: list[ActivityItem] = []

    waterings = select(Watering).join(Plant).where(Plant.space_id == space.id)
    notes = select(Note).where(Note.space_id == space.id)
    stages = select(StageEvent).join(Plant).where(Plant.space_id == space.id)
    if plant_id is not None:
        waterings = waterings.where(Watering.plant_id == plant_id)
        notes = notes.where(Note.plant_id == plant_id)
        stages = stages.where(StageEvent.plant_id == plant_id)

    for w in db.scalars(waterings.order_by(Watering.at.desc()).limit(limit)):
        items.append(
            ActivityItem(
                kind="riego",
                id=w.id,
                at=w.at,
                plant_id=w.plant_id,
                plant_number=numbers.get(w.plant_id),
                data={
                    "ec_in": w.ec_in,
                    "ec_runoff": w.ec_runoff,
                    "ph_in": w.ph_in,
                    "ph_runoff": w.ph_runoff,
                    "volume_ml": w.volume_ml,
                },
            )
        )
    for n in db.scalars(notes.order_by(Note.at.desc()).limit(limit)):
        items.append(
            ActivityItem(
                kind="nota",
                id=n.id,
                at=n.at,
                plant_id=n.plant_id,
                plant_number=numbers.get(n.plant_id) if n.plant_id else None,
                data={"text": n.text, "photos": len(n.photos)},
            )
        )
    for e in db.scalars(stages.order_by(StageEvent.started_at.desc()).limit(limit)):
        items.append(
            ActivityItem(
                kind="etapa",
                id=e.id,
                at=e.started_at,
                plant_id=e.plant_id,
                plant_number=numbers.get(e.plant_id),
                data={"stage": e.stage},
            )
        )
    if plant_id is None:
        reservoir = (
            select(ReservoirLog)
            .where(ReservoirLog.space_id == space.id)
            .order_by(ReservoirLog.at.desc())
            .limit(limit)
        )
        for r in db.scalars(reservoir):
            items.append(
                ActivityItem(
                    kind="tanque",
                    id=r.id,
                    at=r.at,
                    data={"kind": r.kind, "ec": r.ec, "ph": r.ph, "volume_l": r.volume_l},
                )
            )

        alerts = (
            select(Alert)
            .where(Alert.space_id == space.id, Alert.status != AlertStatus.pendiente)
            .order_by(Alert.confirmed_at.desc())
            .limit(limit)
        )
        for a in db.scalars(alerts):
            title, detail = describe(db, a)
            items.append(
                ActivityItem(
                    kind="alerta",
                    id=a.id,
                    at=a.confirmed_at or a.started_at,
                    plant_id=a.plant_id,
                    plant_number=numbers.get(a.plant_id) if a.plant_id else None,
                    data={"title": title, "detail": detail, "status": a.status, "alert_kind": a.kind},
                )
            )

    items.sort(key=lambda i: i.at, reverse=True)
    return items[:limit]
