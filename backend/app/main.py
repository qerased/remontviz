from pathlib import Path
from tempfile import NamedTemporaryFile
from uuid import uuid4

from fastapi import Depends, FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from .config import settings
from .database import Base, engine, get_db
from .importer import clear_all_data, export_xlsx, import_xlsx
from .models import Category, Item, ItemImage, Room, Suggestion, Task
from .schemas import (
    CategoryCreate,
    CategoryRead,
    ItemCreate,
    ItemRead,
    ItemUpdate,
    RoomCreate,
    RoomRead,
    SuggestionCreate,
    SuggestionRead,
    TaskCreate,
    TaskRead,
    TaskUpdate,
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Remontviz API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=settings.uploads_dir), name="uploads")


def _with_item_relations(query):
    return query.options(joinedload(Item.room), joinedload(Item.category), joinedload(Item.images))


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/rooms", response_model=list[RoomRead])
def list_rooms(db: Session = Depends(get_db)):
    return db.query(Room).order_by(Room.sort_order, Room.name).all()


@app.post("/rooms", response_model=RoomRead)
def create_room(payload: RoomCreate, db: Session = Depends(get_db)):
    existing = db.query(Room).filter(Room.name == payload.name).one_or_none()
    if existing:
        return existing
    room = Room(name=payload.name)
    db.add(room)
    db.commit()
    db.refresh(room)
    return room


@app.get("/categories", response_model=list[CategoryRead])
def list_categories(db: Session = Depends(get_db)):
    return db.query(Category).order_by(Category.sort_order, Category.name).all()


@app.post("/categories", response_model=CategoryRead)
def create_category(payload: CategoryCreate, db: Session = Depends(get_db)):
    existing = db.query(Category).filter(Category.name == payload.name).one_or_none()
    if existing:
        return existing
    category = Category(name=payload.name)
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@app.get("/suggestions", response_model=list[SuggestionRead])
def list_suggestions(db: Session = Depends(get_db)):
    return db.query(Suggestion).order_by(Suggestion.created_at.desc(), Suggestion.id.desc()).all()


@app.post("/suggestions", response_model=SuggestionRead)
def create_suggestion(payload: SuggestionCreate, db: Session = Depends(get_db)):
    suggestion = Suggestion(
        url=payload.url.strip(),
        title=payload.title.strip() if payload.title else None,
        notes=payload.notes.strip() if payload.notes else None,
    )
    if not suggestion.url:
        raise HTTPException(status_code=400, detail="Ссылка обязательна")
    db.add(suggestion)
    db.commit()
    db.refresh(suggestion)
    return suggestion


@app.delete("/suggestions/{suggestion_id}")
def delete_suggestion(suggestion_id: int, db: Session = Depends(get_db)):
    suggestion = db.query(Suggestion).filter(Suggestion.id == suggestion_id).one_or_none()
    if suggestion is None:
        raise HTTPException(status_code=404, detail="Suggestion not found")
    db.delete(suggestion)
    db.commit()
    return {"ok": True}


@app.get("/tasks", response_model=list[TaskRead])
def list_tasks(db: Session = Depends(get_db)):
    return db.query(Task).order_by(Task.is_done, Task.created_at.desc(), Task.id.desc()).all()


@app.post("/tasks", response_model=TaskRead)
def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Текст задачи обязателен")
    task = Task(text=text)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


@app.patch("/tasks/{task_id}", response_model=TaskRead)
def update_task(task_id: int, payload: TaskUpdate, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).one_or_none()
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    if payload.text is not None:
        text = payload.text.strip()
        if not text:
            raise HTTPException(status_code=400, detail="Текст задачи обязателен")
        task.text = text
    if payload.is_done is not None:
        task.is_done = payload.is_done
    db.commit()
    db.refresh(task)
    return task


@app.delete("/tasks/{task_id}")
def delete_task(task_id: int, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.id == task_id).one_or_none()
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    db.delete(task)
    db.commit()
    return {"ok": True}


@app.get("/items", response_model=list[ItemRead])
def list_items(
    room_id: int | None = None,
    category_id: int | None = None,
    is_selected: bool | None = None,
    has_image: bool | None = None,
    has_price: bool | None = None,
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
):
    query = _with_item_relations(db.query(Item))
    if room_id is not None:
        query = query.filter(Item.room_id == room_id)
    if category_id is not None:
        query = query.filter(Item.category_id == category_id)
    if is_selected is not None:
        query = query.filter(Item.is_selected == is_selected)
    if has_price is True:
        query = query.filter(Item.price.isnot(None))
    if has_price is False:
        query = query.filter(Item.price.is_(None))
    if search:
        pattern = f"%{search}%"
        query = query.filter(or_(Item.title.ilike(pattern), Item.notes.ilike(pattern)))
    items = query.order_by(Item.room_id, Item.category_id, Item.id).all()
    if has_image is None:
        return items
    return [item for item in items if bool(item.images) is has_image]


@app.post("/items", response_model=ItemRead)
def create_item(payload: ItemCreate, db: Session = Depends(get_db)):
    item = Item(**payload.model_dump())
    if item.total_price is None and item.price is not None and item.quantity is not None:
        item.total_price = item.price * item.quantity
    db.add(item)
    db.commit()
    item = _with_item_relations(db.query(Item)).filter(Item.id == item.id).one()
    return item


@app.get("/items/{item_id}", response_model=ItemRead)
def get_item(item_id: int, db: Session = Depends(get_db)):
    item = _with_item_relations(db.query(Item)).filter(Item.id == item_id).one_or_none()
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    return item


@app.patch("/items/{item_id}", response_model=ItemRead)
def update_item(item_id: int, payload: ItemUpdate, db: Session = Depends(get_db)):
    item = db.query(Item).filter(Item.id == item_id).one_or_none()
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    if item.price is not None and item.quantity is not None:
        item.total_price = item.price * item.quantity
    db.commit()
    return _with_item_relations(db.query(Item)).filter(Item.id == item_id).one()


@app.delete("/items/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(Item).filter(Item.id == item_id).one_or_none()
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(item)
    db.commit()
    return {"ok": True}


@app.post("/items/{item_id}/images", response_model=ItemRead)
async def upload_item_image(item_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    item = db.query(Item).filter(Item.id == item_id).one_or_none()
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    suffix = Path(file.filename or "image").suffix or ".jpg"
    rel_path = Path("uploaded") / f"{uuid4().hex}{suffix}"
    target = settings.uploads_dir / rel_path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(await file.read())
    db.add(
        ItemImage(
            item_id=item.id,
            file_path=str(rel_path),
            original_filename=file.filename,
            sort_order=len(item.images),
        )
    )
    db.commit()
    return _with_item_relations(db.query(Item)).filter(Item.id == item_id).one()


@app.delete("/images/{image_id}")
def delete_image(image_id: int, db: Session = Depends(get_db)):
    image = db.query(ItemImage).filter(ItemImage.id == image_id).one_or_none()
    if image is None:
        raise HTTPException(status_code=404, detail="Image not found")
    target = settings.uploads_dir / image.file_path
    db.delete(image)
    db.commit()
    if target.exists():
        target.unlink()
    return {"ok": True}


@app.post("/import/xlsx")
def import_default_xlsx(db: Session = Depends(get_db)):
    path = Path("data.xlsx")
    if not path.exists():
        raise HTTPException(status_code=404, detail="data.xlsx not found")
    return import_xlsx(db, path)


@app.post("/import/xlsx-upload")
async def import_uploaded_xlsx(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename or not file.filename.lower().endswith(".xlsx"):
        raise HTTPException(status_code=400, detail="Нужен файл .xlsx")

    with NamedTemporaryFile(delete=False, suffix=".xlsx") as tmp:
        tmp.write(await file.read())
        tmp_path = Path(tmp.name)
    try:
        return import_xlsx(db, tmp_path)
    finally:
        tmp_path.unlink(missing_ok=True)


@app.delete("/data")
def delete_all_data(db: Session = Depends(get_db)):
    return clear_all_data(db)


@app.get("/export/xlsx")
def export_current_xlsx(selected_only: bool = False, db: Session = Depends(get_db)):
    output = export_xlsx(db, selected_only=selected_only)
    filename = "remontviz-selected.xlsx" if selected_only else "remontviz-export.xlsx"
    headers = {"Content-Disposition": f'attachment; filename="{filename}"'}
    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers=headers,
    )
