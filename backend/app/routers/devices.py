from fastapi import APIRouter, Depends, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.db import get_db
from app.models import Device, User
from app.schemas import DeviceOut, DeviceUpdate
from app.security import current_user
from app.services import get_space, not_found

router = APIRouter(prefix="/devices", tags=["dispositivos"])


def get_device(db: Session, user: User, device_pk: int) -> Device:
    """Nodos propios o recién detectados (sin dueño todavía)."""
    device = db.get(Device, device_pk)
    if device is None or device.owner_id not in (None, user.id):
        raise not_found("Dispositivo")
    return device


@router.get("", response_model=list[DeviceOut])
def list_devices(db: Session = Depends(get_db), user: User = Depends(current_user)):
    query = (
        select(Device)
        .where(or_(Device.owner_id == user.id, Device.owner_id.is_(None)))
        .order_by(Device.created_at)
    )
    return [DeviceOut.from_device(d) for d in db.scalars(query)]


@router.patch("/{device_pk}", response_model=DeviceOut)
def update_device(
    device_pk: int,
    body: DeviceUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    """Renombra el nodo o lo asigna a un espacio. Asignar un nodo nuevo lo reclama para el usuario."""
    device = get_device(db, user, device_pk)
    data = body.model_dump(exclude_unset=True)
    if "space_id" in data:
        if data["space_id"] is not None:
            get_space(db, user, data["space_id"])  # 404 si no es del usuario
        device.space_id = data["space_id"]
        device.owner_id = user.id
    if "name" in data:
        device.name = (data["name"] or "").strip() or None
        device.owner_id = user.id
    db.commit()
    return DeviceOut.from_device(device)


@router.delete("/{device_pk}", status_code=status.HTTP_204_NO_CONTENT)
def delete_device(device_pk: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    device = get_device(db, user, device_pk)
    db.delete(device)  # borra también sus lecturas
    db.commit()
