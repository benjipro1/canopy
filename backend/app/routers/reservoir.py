from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_db, utcnow
from app.models import ReservoirLog, User
from app.schemas import ReservoirIn, ReservoirOut
from app.security import current_user
from app.services import get_space, not_found

router = APIRouter(tags=["tanque"])


@router.get("/spaces/{space_id}/reservoir", response_model=list[ReservoirOut])
def list_reservoir_logs(
    space_id: int,
    limit: int = Query(default=100, ge=1, le=1000),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    space = get_space(db, user, space_id)
    query = (
        select(ReservoirLog)
        .where(ReservoirLog.space_id == space.id)
        .order_by(ReservoirLog.at.desc())
        .limit(limit)
    )
    return db.scalars(query).all()


@router.post(
    "/spaces/{space_id}/reservoir",
    response_model=ReservoirOut,
    status_code=status.HTTP_201_CREATED,
)
def create_reservoir_log(
    space_id: int,
    body: ReservoirIn,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    space = get_space(db, user, space_id)
    data = body.model_dump()
    data["at"] = data["at"] or utcnow()
    log = ReservoirLog(owner_id=user.id, space_id=space.id, **data)
    db.add(log)
    db.commit()
    return log


@router.delete("/reservoir/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reservoir_log(
    log_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)
):
    log = db.get(ReservoirLog, log_id)
    if log is None or log.owner_id != user.id:
        raise not_found("Registro de tanque")
    db.delete(log)
    db.commit()
