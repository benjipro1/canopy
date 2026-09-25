import uuid
from datetime import datetime
from io import BytesIO

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.db import get_db, utcnow
from app.models import Note, Photo, User
from app.schemas import NoteOut, PhotoOut
from app.security import current_user
from app.services import get_plant, get_space, not_found

router = APIRouter(tags=["notas"])


def note_out(note: Note) -> NoteOut:
    return NoteOut(
        id=note.id,
        space_id=note.space_id,
        plant_id=note.plant_id,
        text=note.text,
        at=note.at,
        photos=[PhotoOut(id=p.id, url=f"/api/photos/{p.id}") for p in note.photos],
    )


def save_photo(upload: UploadFile) -> str:
    """Reduce la foto, corrige la orientación y la guarda como JPEG sin EXIF (sin GPS)."""
    settings = get_settings()
    raw = upload.file.read(settings.max_upload_mb * 1024 * 1024 + 1)
    if len(raw) > settings.max_upload_mb * 1024 * 1024:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            f"La foto supera {settings.max_upload_mb} MB",
        )
    try:
        image = ImageOps.exif_transpose(Image.open(BytesIO(raw)))
    except (UnidentifiedImageError, OSError):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "Archivo de imagen no válido")
    image.thumbnail((settings.photo_max_side, settings.photo_max_side))
    filename = f"{uuid.uuid4().hex}.jpg"
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    image.convert("RGB").save(settings.upload_dir / filename, "JPEG", quality=85)
    return filename


@router.get("/spaces/{space_id}/notes", response_model=list[NoteOut])
def list_notes(
    space_id: int,
    plant_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    space = get_space(db, user, space_id)
    query = select(Note).where(Note.space_id == space.id).order_by(Note.at.desc())
    if plant_id is not None:
        query = query.where(Note.plant_id == plant_id)
    return [note_out(n) for n in db.scalars(query)]


@router.post("/notes", response_model=NoteOut, status_code=status.HTTP_201_CREATED)
def create_note(
    space_id: int = Form(),
    text: str = Form(min_length=1),
    plant_id: int | None = Form(default=None),
    at: datetime | None = Form(default=None),
    photos: list[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    user: User = Depends(current_user),
):
    space = get_space(db, user, space_id)
    if plant_id is not None and get_plant(db, user, plant_id).space_id != space.id:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, "La planta no es de este espacio")
    note = Note(owner_id=user.id, space_id=space.id, plant_id=plant_id, text=text, at=at or utcnow())
    for upload in photos:
        note.photos.append(
            Photo(owner_id=user.id, filename=save_photo(upload), content_type="image/jpeg")
        )
    db.add(note)
    db.commit()
    return note_out(note)


@router.delete("/notes/{note_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_note(note_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    note = db.get(Note, note_id)
    if note is None or note.owner_id != user.id:
        raise not_found("Nota")
    files = [get_settings().upload_dir / p.filename for p in note.photos]
    db.delete(note)
    db.commit()
    for path in files:
        path.unlink(missing_ok=True)


@router.get("/photos/{photo_id}")
def read_photo(photo_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    photo = db.get(Photo, photo_id)
    if photo is None or photo.owner_id != user.id:
        raise not_found("Foto")
    path = get_settings().upload_dir / photo.filename
    if not path.exists():
        raise not_found("Foto")
    return FileResponse(
        path, media_type=photo.content_type, headers={"Cache-Control": "private, max-age=31536000"}
    )
