# Electronics Store

Flask + Neon backend and React/Vite frontend for a conversational electronics-components store.

## Local foundation

1. Copy `.env.example` to `.env` and replace development secrets.
2. Install Python dependencies with `uv sync --dev` once `uv` is available.
3. Start infrastructure with `docker compose up -d postgres redis minio`.
4. Run the API with `flask --app apps.api.wsgi:app run --port 8000`.
5. Run tests with `uv run pytest`.

The Neon pooled URL is for runtime traffic; `DATABASE_URL_DIRECT` is reserved for migrations and index builds. Never use production credentials for local work.

