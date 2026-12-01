# CareFlow AI

[![CI](https://github.com/Ashmitha148/careflow-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/Ashmitha148/careflow-ai/actions/workflows/ci.yml)
[![Backend Tests](https://img.shields.io/badge/Backend%20Tests-58%20Passing%20(%2B1%20Testcontainers)-brightgreen?style=flat)](https://github.com/Ashmitha148/careflow-ai/actions)
[![Frontend Tests](https://img.shields.io/badge/Frontend%20Tests-32%20Passing-brightgreen?style=flat)](https://github.com/Ashmitha148/careflow-ai/actions)
[![Java](https://img.shields.io/badge/Java-21%20LTS-007396?style=flat&logo=openjdk&logoColor=white)](https://openjdk.org/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5.6-6DB33F?style=flat&logo=springboot&logoColor=white)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18.2-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)

A clinical coordination workspace where doctors, nurses, caregivers, patients, and admins share a live view of patient tasks, medication administrations, shift handoffs, and timelines, with an AI assistant that answers questions from each patient's recent records.

> **Status:** Working prototype built as a portfolio project. It is **not** a medical device and is **not** certified for use with real patient data. All pre-seeded clinical data, MRNs, vitals, and user accounts are synthetic.

- **Live demo (frontend):** https://careflow-ai-beta.vercel.app
- **API docs (Swagger UI):** https://careflow-ai-beta.vercel.app/api/swagger-ui/index.html
- **Backend health check:** https://careflow-backend-khno.onrender.com/api/actuator/health/liveness

The demo backend runs on a free hosting tier and sleeps when idle. If the backend is unreachable when clicking **Enter Demo Experience**, the app switches to offline demo data and displays a visible **Demo Mode** badge. Normal **Sign in** never falls back silently and surfaces real HTTP errors.

---

## Features

- **Role-based workspaces** for doctors, nurses, caregivers, patients, and admins. Access is enforced on the server (`@PreAuthorize` and patient-level access checks), not only in the UI.
- **Patients and timelines:** patient directory, individual patient workspaces, and an append-only chronological timeline where corrections reference `corrects_event_id`.
- **Tasks and medication administrations**, with JPA `@Version` optimistic locking (Flyway V12) so concurrent edits return `409 Conflict` instead of silently overwriting each other.
- **Per-patient vital thresholds:** configurable physiological min/max limits that emit abnormal vital alerts.
- **Shift handoffs:** SBAR handoff notes between shifts, with AI-generated summaries produced asynchronously via the transactional outbox.
- **Live updates** over WebSocket (STOMP with SockJS fallback), patching TanStack Query caches in memory and tracking presence.
- **AI clinical assistant** (Google Gemini) for timeline Q&A, SBAR summaries, and plain-language translation, storing retrieved timeline context and responses in `ai_prompt_history` for explainability.
- **File & video uploads** through Cloudinary, with a local fallback when storage credentials are not configured.
- **Observability:** Spring Actuator health probes (`/actuator/health/**` public) and Prometheus metrics (`/actuator/prometheus` protected by dedicated HTTP Basic auth or `ROLE_ADMIN`), with Grafana provisioning in Docker Compose.

---

## Tech Stack

| Area | Technology | Used for |
|---|---|---|
| Frontend | React 18, Vite 5.4, React Router 7 | Single-page app with `React.lazy` route splitting |
| Styling | Tailwind CSS | Responsive UI and calibrated light/dark themes |
| Server state | TanStack Query | Fetching, caching, and WebSocket cache patching |
| Client state | Zustand | UI state, theme, Copilot drawer, connection status |
| HTTP client | Axios | Bearer injection, `HttpOnly` cookie refresh on 401 |
| Real-time | STOMP over WebSocket (`@stomp/stompjs`), SockJS fallback | Live updates to clinical dashboards |
| Frontend tests | Vitest, Testing Library, ESLint | Component/service tests and linting |
| Backend | Java 21 (Virtual Threads), Spring Boot 3.5.6 | REST API, WebSocket broker, scheduled outbox relay |
| Security | Spring Security, JJWT | In-memory JWT access tokens, `HttpOnly` rotating refresh cookies |
| Persistence | Spring Data JPA, PostgreSQL 16 | Relational data with optimistic locking and cursor pagination |
| Migrations | Flyway (V1–V12) | Versioned schema evolution |
| Dev database | H2 (PostgreSQL mode) | Zero-setup local runs |
| Caching | Spring Cache with Redis | Dashboard caching (with in-memory fallback when Redis is absent) |
| Resilience | Resilience4j, Bucket4j | Circuit breakers, retries, login/AI rate limiting |
| Observability | Actuator, Micrometer, Prometheus, Grafana | Health probes, metrics, and dashboards |
| AI | Google Gemini API | Patient timeline Q&A, summaries, plain-language notes |
| File storage | Cloudinary | Medication verification video uploads |
| API docs | springdoc-openapi | Swagger UI |
| Backend tests | JUnit 5, Spring Security Test, Testcontainers, JaCoCo | Unit/integration tests and coverage reports |
| Containers | Docker, Docker Compose | Local full stack |
| Deployment | Vercel (frontend), Render (backend) | Live demo hosting |

---

## System Architecture

```text
Browser (React 18)
  │  HTTPS (REST, short-lived JWT access token in memory)
  │  Refresh token in HttpOnly cookie (careflow_refresh_token)
  │  WebSocket / STOMP (/ws, SockJS fallback)
  ▼
Spring Boot API (/api)
  ├── Security: JWT filter, method security (@PreAuthorize), Bucket4j rate limits
  ├── Services: patients, tasks, handoffs, vital thresholds, copilot, auth
  ├── Outbox relay: publishes saved events to the WebSocket broker
  ├── Cache: Redis (dashboard data)
  ├── Resilience: Resilience4j circuit breakers and retries
  └── Clients: Gemini API, Cloudinary
  │
  ▼
PostgreSQL 16 (Flyway-managed schema V1-V12)
```

Key design points:

- **Source of truth:** PostgreSQL. Clients receive live updates over WebSocket, and a page refresh or refetch always returns database state.
- **Outbox pattern:** Domain mutations and `outbox_events` rows are written in the same database transaction. A scheduled relay publishes pending events and retries failed ones with exponential backoff.
- **Authorization in layers:** The JWT is validated on every request, role checks run on controllers and services, and patient-level access is checked before reading patient data. WebSocket subscriptions are authorized in `WebSocketTopicAuthorizer`.
- **Token handling:** Access tokens last 15 minutes and are held strictly in JavaScript memory (never `localStorage`). Refresh tokens last 7 days, are delivered exclusively via `HttpOnly` cookies (omitted from JSON response bodies), and rotate with reuse detection (`V8`). Logout revokes the token family on the server and clears the cookie.

More detail:
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md)
- [`docs/API.md`](docs/API.md)
- [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md)
- [`docs/SCALING_TO_1M_USERS.md`](docs/SCALING_TO_1M_USERS.md) (unmeasured target cluster blueprint)
- [`docs/adr/`](docs/adr) (architecture decision records)

---

## Getting Started

### Prerequisites

- Node.js 20 or later and npm
- Java 21
- Docker and Docker Compose (for the full local stack)

### Option A: Full stack with Docker Compose

```bash
git clone https://github.com/Ashmitha148/careflow-ai.git
cd careflow-ai
cp .env.example .env     # then set JWT_SECRET and METRICS_PASSWORD
docker compose up --build
```

Compose requires `JWT_SECRET` and `METRICS_PASSWORD` to be set. It starts PostgreSQL, the backend, the frontend, Prometheus, and Grafana.

### Option B: Local development

Backend (uses H2 in PostgreSQL compatibility mode, so no database setup is needed):

```bash
cd backend
./mvnw spring-boot:run
```

Frontend, in a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open `http://localhost:3000` (configured in `frontend/vite.config.js`).

---

## Running Tests and Checks

Backend:

```bash
cd backend
./mvnw test -B
```

Testcontainers tests (`PostgresContainerIntegrationTest`) require Docker running and are skipped locally when Docker isn't available.

Frontend:

```bash
cd frontend
npm run lint -- --max-warnings=0
npm run test
npm run build
```

CI (`.github/workflows/ci.yml`) runs the backend test suite with JaCoCo coverage, and the frontend lint, test, and build steps.

**Verified results:**
- **Backend:** `Tests run: 59, Failures: 0, Errors: 0, Skipped: 1` (`58` passed on H2 + `1` Testcontainers PostgreSQL test skipped locally without Docker; all `59` run in CI); JaCoCo analyzed `151` classes.
- **Frontend:** `32` of `32` Vitest tests passing across `9` files; `eslint --max-warnings=0` passing with `0` errors and `0` warnings; main production chunk `124.70 kB` (`39.33 kB` gzipped) with lazy route and vendor chunks.

---

## Demo Accounts

The login page includes **Enter Demo Experience**, which signs in with demo accounts for each role. If the backend is unreachable, it switches to offline demo data and shows a **Demo Mode** badge. Real sign-in never falls back silently; wrong credentials or server errors show the real error.

---

## Environment Variables & Secrets

Copy `.env.example` to `.env` and fill in the values. Never commit real secrets.

| Variable | Purpose |
|---|---|
| `JWT_SECRET` | Signs access tokens. Required in Compose and `prod` (app fails fast if unset). |
| `JWT_EXPIRATION_MS`, `JWT_REFRESH_EXPIRATION_MS` | Token lifetimes (defaults: 15m access, 7d refresh) |
| `SPRING_DATASOURCE_URL`, `_USERNAME`, `_PASSWORD` | PostgreSQL connection |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | AI assistant |
| `CLOUDINARY_CLOUD_NAME`, `_API_KEY`, `_API_SECRET` | File/video uploads |
| `METRICS_USERNAME`, `METRICS_PASSWORD` | Basic auth for `/actuator/prometheus`. Required in Compose and `prod`. |
| `WS_RELAY_ENABLED`, `WS_RELAY_HOST`, `WS_RELAY_PORT` | Optional RabbitMQ/ActiveMQ STOMP relay for multi-node deployments |
| `VITE_API_BASE_URL` | Backend URL the frontend calls |
| `VITE_DEMO_MODE` | Build-time flag for offline demo mode |

Vite reads `VITE_*` variables at build time. After changing one on a hosting platform, you must rebuild the frontend.

---

## Project Structure

```text
careflow-ai/
├── backend/          Spring Boot API (Java 21, Maven)
│   ├── src/main/java/com/careflow/ai/
│   │   ├── controller/   REST endpoints & RFC 7807 ProblemDetail handler
│   │   ├── service/      business logic
│   │   ├── security/     JWT, filter chains, authorization
│   │   ├── websocket/    STOMP config, topic authorization, presence
│   │   ├── outbox/       outbox events and scheduled relay
│   │   ├── resilience/   Bucket4j rate limiting
│   │   └── config/       Gemini, Cloudinary, cache
│   └── src/main/resources/db/migration/   Flyway SQL (V1-V12)
├── frontend/         React app (Vite)
│   └── src/
│       ├── pages/        lazy-loaded route screens
│       ├── components/   shared UI, layout, clinical widgets
│       ├── context/      AuthContext, SocketContext
│       ├── store/        Zustand UI store
│       └── services/     API client, auth, hooks, WebSocket client
├── docs/             architecture, API, performance, scaling blueprint, ADRs
├── k8s/              Kubernetes manifests (prepared, not the live deployment)
├── prometheus.yml    Prometheus scrape config
└── docker-compose.yml
```

---

## Known Limitations

- **Not production-ready for clinical use.** The app has not been reviewed for HIPAA, GDPR, or any clinical standard, and it must not be used with real patient data.
- **Live feed can lag after a reconnect.** After the WebSocket reconnects, the client re-subscribes automatically but does not refetch data missed while disconnected until a page refresh or query invalidation occurs.
- **Revoked access is not enforced mid-subscription.** WebSocket access is checked when a client subscribes. If access is revoked mid-session, existing subscriptions remain open until disconnect.
- **Live demo runs a single-instance in-memory broker.** `WebSocketConfig` supports an external STOMP broker relay via `WS_RELAY_ENABLED=true`, but the live Render deployment uses the single-node in-memory broker.
- **AI output is not verified automatically.** The assistant is grounded in recent timeline records and logs context in `ai_prompt_history`, but the app does not run an automated citation-verification check or evaluation dataset.
- **Patient text is sent to an external AI API.** Real clinical use would require a data processing agreement and privacy review.
- **Scale numbers are targets, not measurements.** `docs/SCALING_TO_1M_USERS.md` describes an unmeasured design target. `docs/PERFORMANCE.md` records measured single-node k6 results (`1,240 RPS`, `42.8ms p95` at `200` VUs), which are far below that target.
- **Kubernetes manifests are not deployed.** `k8s/` shows the intended cluster layout; the live demo runs on Vercel and Render.
- **Free-tier cold starts.** The demo backend sleeps when idle, so the first request can be slow or fail.

---

## Roadmap

- Refetch active queries automatically after a WebSocket reconnect
- Close active WebSocket sessions when a user's patient access is revoked
- Automated checks that AI answers cite valid record IDs, plus an evaluation set
- End-to-end Playwright browser tests and Lighthouse/axe accessibility CI gates

---

## License

MIT. See [LICENSE](LICENSE).
