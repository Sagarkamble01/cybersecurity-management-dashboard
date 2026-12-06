#!/bin/sh
set -e

echo "Running Alembic migrations..."
alembic upgrade head

WORKERS="${WEB_CONCURRENCY:-4}"
echo "Starting Gunicorn with ${WORKERS} Uvicorn workers..."
exec gunicorn app.main:app \
  --worker-class uvicorn.workers.UvicornWorker \
  --workers "${WORKERS}" \
  --bind 0.0.0.0:8000 \
  --keep-alive 30 \
  --timeout 60 \
  --access-logfile -
