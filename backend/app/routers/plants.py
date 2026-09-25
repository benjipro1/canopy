from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.alerts import resolve_watering
from app.db import get_db, utcnow
from app.models import StageEvent, User, Watering
from app.schemas import PlantDetail, PlantUpdate, StageChange, WateringIn, WateringOut
from app.security import current_user
from app.services import get_plant, not_found, plant_detail

router = APIRouter(tags=["plantas"])


@router.get("/plants/{plant_id}", response_model=PlantDetail)
def read_plant(plant_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    return plant_detail(get_plant(db, user, plant_id))


@router.patch("/plants/{plant_id}", response_model=PlantDetail)
def update_plant(
    plant_id: int,
    body: PlantUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    plant = get_plant(db, user, plant_id)
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(plant, key, value)
    db.commit()
    return plant_detail(plant)


@router.delete("/plants/{plant_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_plant(plant_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    db.delete(get_plant(db, user, plant_id))
    db.commit()


@router.post("/plants/{plant_id}/stage", response_model=PlantDetail)
def change_plant_stage(
    plant_id: int,
    body: StageChange,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    plant = get_plant(db, user, plant_id)
    plant.stage_events.append(
        StageEvent(owner_id=user.id, stage=body.stage, started_at=body.at or utcnow())
    )
    db.commit()
    return plant_detail(plant)


@router.get("/plants/{plant_id}/waterings", response_model=list[WateringOut])
def list_waterings(
    plant_id: int,
    limit: int = Query(default=100, ge=1, le=1000),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    plant = get_plant(db, user, plant_id)
    query = (
        select(Watering)
        .where(Watering.plant_id == plant.id)
        .order_by(Watering.at.desc())
        .limit(limit)
    )
    return db.scalars(query).all()


@router.post(
    "/plants/{plant_id}/waterings",
    response_model=WateringOut,
    status_code=status.HTTP_201_CREATED,
)
def create_watering(
    plant_id: int,
    body: WateringIn,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    plant = get_plant(db, user, plant_id)
    data = body.model_dump()
    data["at"] = data["at"] or utcnow()
    watering = Watering(owner_id=user.id, plant_id=plant.id, **data)
    db.add(watering)
    db.commit()
    resolve_watering(db, plant.id, watering.at)
    return watering


@router.delete("/waterings/{watering_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_watering(
    watering_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)
):
    watering = db.get(Watering, watering_id)
    if watering is None or watering.owner_id != user.id:
        raise not_found("Riego")
    db.delete(watering)
    db.commit()
