# AegisVault Security — Cybersecurity Monitoring Dashboard

Production-grade, **strict light-theme** Cybersecurity Monitoring & Telemetry Dashboard engineered with FastAPI, SQLAlchemy 2 (async), PostgreSQL, Redis, React 18, TypeScript, Tailwind CSS, TanStack Query, and Recharts.

---

## Architecture & Stack

- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2 (async), asyncpg / PostgreSQL 16, Redis 7, Alembic migrations, PyJWT, Argon2id (`argon2-cffi`), fpdf2, Gunicorn + Uvicorn workers
- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS (light luxury palette: `#FFFFFF`, `#F8FAFC`, `#1D4ED8`, `#3B82F6`, `#C9A24B`), React Router, TanStack Query, `@tanstack/react-virtual`, Recharts, Lucide Icons
- **Deployment**: Docker & Docker Compose (`postgres`, `redis`, `api`, `web`, `nginx`)

---

## Project Structure

```text
.
├── .env.example                 # Template environment variables (no secrets committed)
├── .gitignore                   # Ignores .env, venvs, node_modules, local DBs
├── docker-compose.yml           # 5-service stack: postgres, redis, api, web, nginx
├── SECURITY_CHECKLIST.md        # Verified security, audit, and load test report
├── nginx/
│   └── nginx.conf               # Edge proxy, SSE unbuffered routing, security headers
├── loadtest/
│   └── locustfile.py            # 1,000+ concurrent user Locust load test
├── backend/
│   ├── Dockerfile               # Python 3.12-slim non-root API image
│   ├── entrypoint.sh            # Runs Alembic migrations + Gunicorn UvicornWorkers
│   ├── alembic/                 # Async Alembic migration environment & 0001 schema
│   ├── app/
│   │   ├── api/v1/              # auth, dashboard, alerts, incidents, assets, reports, settings, stream, health
│   │   ├── core/                # config, security, headers, logging, rate_limit, redis
│   │   ├── db/                  # async session pooling & synthetic demo seed data
│   │   ├── models/              # User, RefreshToken, Alert, Incident, Timeline, Asset, ApiKey, AuditLog
│   │   ├── schemas/             # Strict Pydantic v2 validation schemas
│   │   └── services/            # auth_service, dashboard_service, report_service, stream_service
│   └── tests/                   # pytest suite (auth, RBAC, validation, rate limiting, SSE)
└── frontend/
    ├── Dockerfile               # Multi-stage Vite build -> Nginx static runtime
    ├── nginx.conf               # SPA fallback & immutable asset caching
    └── src/
        ├── config/site.ts       # Centralized brand, footer links, and placeholder socials
        ├── context/AuthContext.tsx
        ├── lib/                 # api.ts (in-memory JWT + CSRF + refresh rotation), format.ts
        ├── components/          # layout (Navbar, Footer, AppShell, Breadcrumbs), dashboard, ui
        ├── pages/               # Landing, Auth, Dashboard, Alerts, IncidentDetail, Assets, Reports, Settings, PublicInfo
        └── __tests__/           # Vitest + React Testing Library component tests
```

---

## Quick Start (Docker Compose — Production-Like Stack)

1. Copy `.env.example` to `.env` and replace all placeholder secrets (`JWT_SECRET_KEY`, `JWT_REFRESH_SECRET_KEY`, `POSTGRES_PASSWORD`):
   ```bash
   cp .env.example .env
   ```
2. For local HTTP Docker testing on `http://localhost:8080`, set `COOKIE_SECURE=false` in `.env` (keep `COOKIE_SECURE=true` behind TLS in production).
3. Start all 5 services (`postgres`, `redis`, `api`, `web`, `nginx`):
   ```bash
   docker compose up --build -d
   ```
4. Open `http://localhost:8080`.

---

## Local Development Setup (Without Docker)

### 1. Backend
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/macOS: source .venv/bin/activate
pip install -r requirements-dev.txt
```
Set up `.env` in the repository root (with `DATABASE_URL=sqlite+aiosqlite:///./aegisvault_dev.db`, `REDIS_URL=memory://`, `COOKIE_SECURE=false` for local dev), then run:
```bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://127.0.0.1:5173`.

---

## Seeded Demo Accounts (Synthetic Data Only)

All demo data (alerts, incidents, assets, masked IPs, users) is 100% synthetic:

| Role | Email | Default Demo Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin (CISO)** | `admin@aegisvault.demo` | `AegisDemo!2026` | Full access: register assets, manage team roles, view audit logs, API keys, triage |
| **Analyst (SOC)** | `analyst@aegisvault.demo` | `AegisDemo!2026` | Update alert/incident statuses, append timeline events, manage own API keys, exports |
| **Viewer (Auditor)** | `viewer@aegisvault.demo` | `AegisDemo!2026` | Read-only monitoring across dashboard, alerts, incidents, assets, and CSV/PDF exports |

> Override the demo password via `DEMO_USER_PASSWORD` before first boot.

---

## Running Tests, Audits & Load Tests

### Backend Tests (`pytest`)
```bash
./backend/.venv/Scripts/pytest backend/tests -v
```

### Frontend Build & Component Tests (`Vitest`)
```bash
npm --prefix frontend run build
npm --prefix frontend run test
```

### Dependency Audits
```bash
./backend/.venv/Scripts/pip-audit
npm --prefix frontend audit --audit-level=moderate
```

### High-Concurrency Load Test (`Locust`, 1,050 Concurrent Users)
```bash
./backend/.venv/Scripts/locust -f loadtest/locustfile.py --headless -u 1050 -r 150 -t 20s --host http://127.0.0.1:8001
```
See [SECURITY_CHECKLIST.md](SECURITY_CHECKLIST.md) for verified test, audit, and load-test results.
