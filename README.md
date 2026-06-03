# Remontviz

Responsive apartment estimate app that replaces `data.xlsx`.

## Local Backend

```bash
cd backend
../.venv/bin/python -m pip install -r requirements.txt
cd ..
.venv/bin/uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

Open API docs:

```text
http://localhost:8000/docs
```

Import the existing Excel file:

```bash
curl -X POST http://localhost:8000/import/xlsx
```

## Local Frontend

```bash
cd frontend
pnpm install
pnpm dev
```

Open:

```text
http://localhost:5173
```

## Docker

```bash
docker compose up --build
```

Frontend:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:8000
```
