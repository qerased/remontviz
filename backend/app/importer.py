from pathlib import Path
from uuid import uuid4

from openpyxl import load_workbook
from sqlalchemy.orm import Session

from .config import settings
from .models import Category, Item, ItemImage, Room


def _as_text(value) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def _as_float(value) -> float | None:
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return float(value)
    try:
        return float(str(value).replace(" ", "").replace(",", "."))
    except ValueError:
        return None


def _get_or_create_room(db: Session, name: str, sort_order: int) -> Room:
    room = db.query(Room).filter(Room.name == name).one_or_none()
    if room:
        return room
    room = Room(name=name, sort_order=sort_order)
    db.add(room)
    db.flush()
    return room


def _get_or_create_category(db: Session, name: str) -> Category:
    category = db.query(Category).filter(Category.name == name).one_or_none()
    if category:
        return category
    category = Category(name=name)
    db.add(category)
    db.flush()
    return category


def _image_map(ws) -> dict[int, list]:
    images_by_row: dict[int, list] = {}
    for image in getattr(ws, "_images", []):
        row = image.anchor._from.row + 1
        images_by_row.setdefault(row, []).append(image)
    return images_by_row


def _save_image(image, room_name: str, row_number: int, order: int) -> str:
    ext = (getattr(image, "format", None) or "png").lower()
    if ext == "jpeg":
        ext = "jpg"
    filename = f"{uuid4().hex}.{ext}"
    rel_path = Path("imported") / room_name / f"row-{row_number}-{order}-{filename}"
    target = settings.uploads_dir / rel_path
    target.parent.mkdir(parents=True, exist_ok=True)
    image.ref.seek(0)
    target.write_bytes(image.ref.read())
    return str(rel_path)


def import_xlsx(db: Session, file_path: Path) -> dict[str, int]:
    wb = load_workbook(file_path, data_only=False)
    created_items = 0
    created_images = 0

    for sheet_index, ws in enumerate(wb.worksheets):
        room = _get_or_create_room(db, ws.title, sheet_index)
        images_by_row = _image_map(ws)

        for row_number in range(3, ws.max_row + 1):
            title = _as_text(ws.cell(row_number, 1).value)
            link_label = _as_text(ws.cell(row_number, 2).value)
            dimensions = _as_text(ws.cell(row_number, 3).value)
            image_note = _as_text(ws.cell(row_number, 4).value)
            price = _as_float(ws.cell(row_number, 5).value)
            quantity = _as_float(ws.cell(row_number, 6).value)
            selected_value = ws.cell(row_number, 8).value
            hyperlink = ws.cell(row_number, 2).hyperlink

            has_any_data = any([title, link_label, dimensions, image_note, price, quantity])
            has_images = row_number in images_by_row
            if not has_any_data and not has_images:
                continue

            title = title or f"Позиция {row_number}"
            category = _get_or_create_category(db, title)
            total_price = price * quantity if price is not None and quantity is not None else None

            existing = (
                db.query(Item)
                .filter(Item.source_sheet == ws.title, Item.source_row == row_number)
                .one_or_none()
            )
            if existing:
                item = existing
            else:
                item = Item(room_id=room.id, category_id=category.id, title=title)
                db.add(item)
                created_items += 1

            item.room_id = room.id
            item.category_id = category.id
            item.title = title
            item.link_label = link_label
            item.url = hyperlink.target if hyperlink else None
            item.dimensions = dimensions
            item.price = price
            item.quantity = quantity
            item.total_price = total_price
            item.is_selected = bool(selected_value)
            item.notes = image_note
            item.source_sheet = ws.title
            item.source_row = row_number
            db.flush()

            if has_images and not item.images:
                for order, image in enumerate(images_by_row[row_number]):
                    rel_path = _save_image(image, ws.title, row_number, order)
                    db.add(
                        ItemImage(
                            item_id=item.id,
                            file_path=rel_path,
                            original_filename=f"{ws.title}-{row_number}-{order}",
                            sort_order=order,
                        )
                    )
                    created_images += 1

    db.commit()
    return {"items": created_items, "images": created_images}
