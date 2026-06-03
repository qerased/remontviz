from datetime import datetime

from pydantic import BaseModel, ConfigDict


class RoomCreate(BaseModel):
    name: str


class RoomRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sort_order: int


class CategoryCreate(BaseModel):
    name: str


class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    sort_order: int


class ImageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    file_path: str
    original_filename: str | None
    sort_order: int


class ItemBase(BaseModel):
    room_id: int
    category_id: int
    title: str
    link_label: str | None = None
    url: str | None = None
    dimensions: str | None = None
    price: float | None = None
    quantity: float | None = None
    total_price: float | None = None
    is_selected: bool = False
    notes: str | None = None


class ItemCreate(ItemBase):
    pass


class ItemUpdate(BaseModel):
    room_id: int | None = None
    category_id: int | None = None
    title: str | None = None
    link_label: str | None = None
    url: str | None = None
    dimensions: str | None = None
    price: float | None = None
    quantity: float | None = None
    total_price: float | None = None
    is_selected: bool | None = None
    notes: str | None = None


class ItemRead(ItemBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    room: RoomRead
    category: CategoryRead
    images: list[ImageRead] = []
    created_at: datetime
    updated_at: datetime


class SuggestionCreate(BaseModel):
    url: str
    title: str | None = None
    notes: str | None = None


class SuggestionRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    url: str
    title: str | None
    notes: str | None
    created_at: datetime


class TaskCreate(BaseModel):
    text: str


class TaskUpdate(BaseModel):
    text: str | None = None
    is_done: bool | None = None


class TaskRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    text: str
    is_done: bool
    created_at: datetime
    updated_at: datetime
