# AegisVault — Simple Project Guide & Demo Credentials

## 1. What This Project Is

**AegisVault** is a light-theme **Cybersecurity Monitoring Dashboard** built for Security Operations Center (SOC) teams and fintech/enterprise compliance teams. It lets security staff monitor live threats, investigate incidents, track servers/sensors, and download masked compliance reports in one place.

---

## 2. How It Works (Simple Architecture)

```text
[ Browser (React + Vite) ]
          │
          │  REST API + Live SSE Stream (/api/v1/...)
          ▼
[ Backend API (FastAPI + Python) ]
     ├──► [ Database (SQLite locally / PostgreSQL in Docker) ]  -> Users, Alerts, Incidents, Assets, Audit Logs
     └──► [ Cache & Rate Limiter (In-Memory locally / Redis in Docker) ] -> Fast dashboard stats & request limits
```

1. **Frontend (`frontend/`)**: Built with React 18, TypeScript, Tailwind CSS, TanStack Query, and Recharts. It stays strictly in a bright light theme (`#FFFFFF` / `#F8FAFC` with royal blue `#1D4ED8` and champagne gold `#C9A24B`).
2. **Backend (`backend/`)**: Built with FastAPI and async SQLAlchemy 2. It serves REST endpoints, streams live alerts over Server-Sent Events (SSE), generates CSV/PDF reports, and enforces security rules.
3. **One-Click Local Launcher**: Double-clicking [start-local.bat](file:///c:/Cybersecurity_Management_Dashboard/start-local.bat) runs [launch.py](file:///c:/Cybersecurity_Management_Dashboard/launch.py), starts both the backend (`127.0.0.1:8000`) and frontend (`127.0.0.1:5173`) silently in the background, and opens the dashboard in your browser. Double-click [stop-local.bat](file:///c:/Cybersecurity_Management_Dashboard/stop-local.bat) to shut them down.
4. **Docker Deployment**: [docker-compose.yml](file:///c:/Cybersecurity_Management_Dashboard/docker-compose.yml) packages 5 containers (`postgres`, `redis`, `api` with 4 Gunicorn/Uvicorn workers, `web`, and `nginx` reverse proxy) for production-style horizontal scaling.

---

## 3. Problems Solved & Solutions Built

| Problem | How This Project Solves It |
| :--- | :--- |
| **Alert overload & slow tables** | Uses indexed database queries, **cursor-based pagination** (fast at any depth), debounced search, and a **virtualized table** on `/alerts` so thousands of rows scroll smoothly. |
| **Slow dashboard charts under heavy traffic** | Caches aggregated 24-hour dashboard metrics in **Redis** (15s TTL) so repeated page loads do not recompute heavy queries every time. |
| **Live alerts crashing slow browsers** | Streams new/updated alerts over **SSE** (`/api/v1/stream/alerts`) using a **bounded queue** (drops oldest queued items if a client falls behind, preventing server memory spikes). |
| **Token theft & CSRF attacks** | Keeps short-lived **JWT access tokens (15 min)** in memory only, stores rotating **refresh tokens (7 days)** in `HttpOnly`, `SameSite=Lax` cookies, revokes the whole token family if replay is detected, and requires a matching `X-CSRF-Token` header on cookie flows. |
| **Brute-force login & API abuse** | Hashes passwords with **Argon2id**, locks accounts for **15 minutes after 5 failed logins** (`423 Locked`), and enforces **Redis rate limits** (strict `5/min` on login/register/password reset, returning `429` with `Retry-After`). |
| **Accidental PII / IP leaks in logs & exports** | Automatically masks email addresses (`a***@aegisvault.demo`) and IP octets (`198.51.***.***`) in API responses, CSV/PDF reports, and structured JSON server logs. |
| **Unauthorized edits or untracked admin actions** | Enforces **3 roles** (`admin`, `analyst`, `viewer`) on every API route and records sensitive changes (logins, lockouts, role updates, API key creation/revocation, asset changes) in an **audit log**. |

---

## 4. Main Pages Explained

1. **Landing Page (`/`)**: Product overview, capabilities, compliance badges, pricing tiers, FAQ accordion, and footer links.
2. **Auth Pages (`/login`, `/register`, `/forgot-password`)**: Sign in (with quick demo-role buttons), new account registration (defaults to `viewer`), and non-enumerating password reset request.
3. **Dashboard (`/dashboard`)**: Live KPIs, 24h Alerts Over Time chart, Severity Breakdown donut chart, interactive Geo-IP threat origin map, Top Attacked Endpoints, live SSE Threat Feed, System Health, and Active Incidents.
4. **Alerts Page (`/alerts`)**: Search, severity/status filters, sorting, virtualized rows, status workflow (`New` → `Investigating` → `Resolved`), and cursor pagination.
5. **Incident Detail (`/incidents/:id`)**: Full incident summary, MITRE ATT&CK tactic, response timeline (Analysts/Admins can append notes & change status), correlated alerts, and a direct link back to the affected asset.
6. **Assets & Log Sources (`/assets`)**: Monitored gateways, WAFs, databases, and Kubernetes nodes; Admins can register new log sources.
7. **Reports (`/reports`)**: One-click **Executive PDF** briefing and severity-filtered **Alerts CSV** export with masked source IPs.
8. **Settings (`/settings`)**: Profile editing, SHA-256 hashed API key provisioning/revocation, notification toggles, Team Directory (Admins can update roles), and Admin Audit Logs.
9. **Public Trust & Info Pages**: `/security`, `/docs`, `/status` (live `/health` and `/ready` checks), `/contact`, `/privacy`, and `/terms`.

---

## 5. Demo User IDs & Passwords (For Demo Use Only)

All seeded accounts, alerts, assets, and incidents are **100% synthetic demo data**.

> **Demo Password for all 3 accounts:** `AegisDemo!2026`

| Role | User ID (Email) | Password | Display Name | What You Can Do |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin@aegisvault.demo` | `AegisDemo!2026` | Elena Vance (CISO) | **Full access**: Register assets, change team roles, view Audit Logs, manage API keys, triage alerts & incidents, export reports. |
| **Analyst** | `analyst@aegisvault.demo` | `AegisDemo!2026` | Marcus Sterling (Lead SOC) | **Operations access**: Change alert/incident statuses, post incident timeline notes, create/revoke own API keys, export reports. *(Cannot register assets, change team roles, or view Audit Logs.)* |
| **Viewer** | `viewer@aegisvault.demo` | `AegisDemo!2026` | Clara Lindqvist (Risk Auditor) | **Read-only access**: View dashboard, alerts, incidents, assets, and download CSV/PDF reports. *(Cannot modify alerts, incidents, assets, or API keys.)* |
