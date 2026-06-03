# Remontviz Implementation Plan

## Goal

Replace the current `data.xlsx` apartment estimate with a small responsive web app that is convenient on desktop and mobile.

Core workflows:

- View estimate items by room.
- View items by category, especially as image galleries.
- Open an item from a category/gallery view.
- Add and edit items from phone or desktop.
- Keep links, dimensions, images, prices, quantities, totals, and the "take/buy" flag.
- Deploy later to a VPS and make it accessible from the internet.

## Current Excel Structure

The current file has four sheets, each representing a room:

- `Кухня`
- `Ванная`
- `Спальня`
- `Гостинная`

The repeated columns are:

- `Штука`
- `Ссылка`
- `Размеры`
- `Картинка`
- `Цена за 1 шт`
- `Нужно шт`
- `Итоговая стоимость`
- `Берем`

Images are embedded in the XLSX and can be extracted during import.

Categories are not stored explicitly. In the current data, they are usually implied by the item name, for example `Диван`, `Стол`, `Плитка`, `Кресло`, `Тумбочка`. The app should introduce categories as a first-class entity.

## Recommended Stack

### Frontend

Use `Ionic React + TypeScript + Vite`.

Why:

- Ionic provides mobile-native UI patterns out of the box: tabs, sheets, modals, pickers, lists, segmented controls, inputs, image grids.
- It is still a normal web app, so it works well on desktop and can be deployed to a VPS as static frontend assets.
- Desktop can use a split-pane layout with navigation on the left and content on the right.
- Mobile can use tabs, full-screen forms, bottom sheets, and touch-friendly controls.

### Backend

Use `FastAPI + Python`.

Why:

- Python is convenient for importing `data.xlsx`, extracting embedded images, and running future migration scripts.
- FastAPI is simple, typed, and easy to deploy.
- It gives API docs automatically, useful while developing.

### Database

Use `PostgreSQL`.

Why:

- Reliable and easy to run on a VPS.
- Supports proper relational data for rooms, categories, items, images, users, and future history.
- Easy to back up.

### File Storage

Start with local uploaded files mounted as a Docker volume, for example `/uploads`.

Later, this can be moved to S3-compatible storage or MinIO if needed.

### Deployment

Use `Docker Compose` on the VPS:

- `frontend`
- `backend`
- `postgres`
- `caddy` or `nginx`

Prefer `Caddy` initially because HTTPS is simpler.

## Data Model

Initial tables:

### rooms

- `id`
- `name`
- `sort_order`
- `created_at`
- `updated_at`

### categories

- `id`
- `name`
- `sort_order`
- `created_at`
- `updated_at`

### items

- `id`
- `room_id`
- `category_id`
- `title`
- `link_label`
- `url`
- `dimensions`
- `price`
- `quantity`
- `total_price`
- `is_selected`
- `notes`
- `source_sheet`
- `source_row`
- `created_at`
- `updated_at`

### item_images

- `id`
- `item_id`
- `file_path`
- `original_filename`
- `sort_order`
- `created_at`

### users

For the first deployed version, a single password-protected account is enough.

- `id`
- `email`
- `password_hash`
- `created_at`
- `updated_at`

## Import Plan

1. Read `data.xlsx`.
2. Treat each sheet as a room.
3. Read rows after the header row.
4. Skip fully empty rows.
5. Extract:
   - item title
   - hyperlink label
   - hyperlink URL
   - dimensions
   - embedded image
   - price
   - quantity
   - total price
   - selected flag
6. Save embedded images into an uploads/import directory.
7. Create initial categories from item titles.
8. Keep `source_sheet` and `source_row` for traceability.
9. Provide an admin correction screen later for merging/renaming categories.

## UI Plan

### Main Layout

Desktop:

- Left sidebar with rooms and global category navigation.
- Main area with room/category content.
- Detail drawer or detail page for item editing.

Mobile:

- Bottom tabs:
  - Rooms
  - Categories
  - Selected
  - Add
- Room/category screens use image grids and compact cards.
- Add/edit forms open as full-screen pages or modal sheets.

### Room View

For each room show:

- Total estimate sum.
- Selected sum.
- Number of items.
- Categories in that room.
- Recent or selected item previews.

### Category View

For each category show:

- Image gallery of matching items.
- Filters by room.
- Price range and selected count.
- Card click opens item details.

Example: opening `Диван` should show all sofa images from `Гостинная`, then each image opens the corresponding item.

### Item Detail

Show:

- Large image carousel.
- Title.
- Room.
- Category.
- Price.
- Quantity.
- Total.
- Dimensions.
- Link button.
- Selected/take toggle.
- Notes.
- Edit button.

### Add Item Flow

Fields:

- Room selector, with option to create a new room.
- Category selector, with option to create a new category.
- Item title.
- Link label.
- URL.
- Dimensions.
- Price.
- Quantity.
- Image upload.
- Notes.
- Selected/take toggle.

On mobile, the form should be split into simple sections so it is comfortable to fill from a phone.

## API Plan

Initial endpoints:

- `GET /rooms`
- `POST /rooms`
- `GET /categories`
- `POST /categories`
- `GET /items`
- `POST /items`
- `GET /items/{id}`
- `PATCH /items/{id}`
- `DELETE /items/{id}`
- `POST /items/{id}/images`
- `DELETE /images/{id}`
- `POST /import/xlsx`

Filters for `GET /items`:

- `room_id`
- `category_id`
- `is_selected`
- `has_image`
- `has_price`
- `search`

## Implementation Phases

### Phase 1: Project Scaffold

- Create backend FastAPI app.
- Create frontend Ionic React app.
- Create Docker Compose with PostgreSQL.
- Add local development config.

### Phase 2: Database and Import

- Add SQLAlchemy or SQLModel models.
- Add Alembic migrations.
- Implement XLSX import script.
- Extract embedded images.
- Seed database from current `data.xlsx`.

### Phase 3: Read-Only UI

- Rooms list.
- Room detail page.
- Categories list.
- Category gallery page.
- Item detail page.

### Phase 4: Editing UI

- Add item.
- Edit item.
- Upload/replace images.
- Create room/category inline.
- Toggle selected/take flag.

### Phase 5: Deployment Readiness

- Add basic authentication.
- Add production Docker Compose.
- Add Caddy/Nginx config.
- Add backup notes for PostgreSQL and uploads.

### Phase 6: Nice-to-Have Improvements

- Category merge/rename tool.
- Export back to XLSX.
- Price history.
- Comments/notes per item.
- Multiple images per item.
- Comparison view for alternatives in the same category.
- PWA install support for phone home screen.

## Local Development Requirements

Recommended local tools:

- Node.js LTS
- pnpm
- Python 3.12+
- Docker
- Docker Compose
- Git

Optional but useful:

- VS Code
- PostgreSQL client such as DBeaver, TablePlus, or `psql`
- `just` or `make` for common project commands
