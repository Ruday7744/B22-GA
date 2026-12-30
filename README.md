# Neel Task

A responsive task dashboard with a persistent Node.js API.

## Run with Docker Compose

Requirements: Docker with Docker Compose.

```bash
docker compose up --build
```

Open <http://localhost:8080>.

The API is available at <http://localhost:8080/api/tasks>. Task data persists in the
`task-data` Docker volume.

## Local development

Frontend:

```bash
python -m http.server 4173 --directory app
```

Backend:

```bash
PORT=3000 DATA_FILE=./backend/data/tasks.json node backend/server.js
```
