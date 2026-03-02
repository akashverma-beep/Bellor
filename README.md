# Bellor
Smart Mobility Safety & Tracking Platform for ambulance dispatch, hospital admission, live tracking, and in‑hospital workflows.

## Repository Layout
- `backend/` – Express + Socket.IO API, PostgreSQL via Sequelize, Swagger docs in `backend/docs/openapi.yaml`.
- `client/` – Frontend (see its own README if present).
- `ambulance-app/` – Mobile app scaffold (not covered here).

## Tech Stack
- Node.js (recommended: v18+ LTS), Express 5, Socket.IO, Sequelize (PostgreSQL), JWT auth.
- Security middleware: Helmet, CORS (whitelist + LAN dev allowance), rate limiting, HTTPS enforcement toggle.
- Logging: Winston + Morgan.
- API docs: Swagger UI served from local OpenAPI spec.

## Quick Start (Backend)
1) `cd backend`
2) Install deps: `npm install`
3) Copy env: `cp .env.example .env` and fill required fields (see table below).
4) Create database & user in PostgreSQL matching `DB_NAME/DB_USER/DB_PASSWORD`.
5) Run migrations: `npm run migrate`
6) (Optional) Seed baseline data: `npm run seed`
7) Start API:
   - Dev: `npm run dev` (nodemon)
   - Prod: `NODE_ENV=production npm start`

Health checks: `GET /api/health` and `GET /` should return success JSON once the server is up.

## Environment Variables (backend/.env)
| Key | Purpose | Default/Example |
| --- | --- | --- |
| PORT | HTTP port | 5000 |
| NODE_ENV | `development`/`production` | development |
| CORS_ORIGIN | Comma-separated allowed origins | http://localhost:3000 |
| REQUIRE_HTTPS | Enforce HTTPS + HSTS | false |
| DB_HOST / DB_PORT / DB_NAME / DB_USER / DB_PASSWORD | PostgreSQL connection | (required) |
| DB_SSL / DB_SSL_REJECT_UNAUTHORIZED | SSL options for managed DBs | empty |
| JWT_SECRET | Signing key for access tokens | (required) |
| JWT_EXPIRES_IN | Token TTL | 7d |
| BCRYPT_SALT_ROUNDS | Password hashing cost | 10 |
| COOKIE_SECURE / COOKIE_SAMESITE / COOKIE_DOMAIN | Auth cookie settings | false / (empty) / (empty) |
| TRACK_BASE_URL | Public base URL for tracking links | e.g. https://track.bellor.com |
| TRACK_TOKEN_SECRET | Override JWT secret for tracking links | defaults to JWT_SECRET |
| TRACK_TOKEN_TTL_SEC | Tracking link expiry (seconds) | 7200 |
| ALERT_PROVIDER | TWILIO or EXOTEL | TWILIO |
| TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_PHONE_FROM / TWILIO_WHATSAPP_FROM | SMS/WhatsApp alerts | (provider) |
| EXOTEL_SID / EXOTEL_TOKEN / EXOTEL_FROM / EXOTEL_DOMAIN | Alternative alert provider | api.exotel.com |
| PHONE_DEFAULT_COUNTRY | Country code fallback | 91 |
| SMS_ENABLED | Toggle messaging | true |
| GOOGLE_MAPS_KEY / GOOGLE_PLACES_API_KEY | Directions & Places | (required for maps) |
| GOOGLE_PLACES_LANG / GOOGLE_PLACES_REGION | Localization | en / IN |
| AMBULANCE_STATUS_ON_DUTY / AMBULANCE_STATUS_AVAILABLE | Status labels | On Duty / Available |
| DRIVER_STATUS_ON_DUTY / DRIVER_STATUS_AVAILABLE | Status labels | On Duty / Available |

Keep `.env` out of version control; rotate secrets before production.

## Database Workflow (Sequelize CLI)
- Migrate up: `npm run migrate`
- Undo last: `npm run migrate:undo`
- Redo: `npm run migrate:redo`
- Seed: `npm run seed`
- Undo seeds: `npm run seed:undo`

## Running & Deployment
- Development: `npm run dev` (hot reload).
- Production: `npm start` with `NODE_ENV=production`, `REQUIRE_HTTPS=true`, and strong secrets.
- Behind a proxy/load balancer set `trust proxy` is already enabled; ensure `X-Forwarded-Proto` is passed for HTTPS enforcement.
- Configure process manager (PM2/systemd) and log rotation; Winston logs to console by default.
- Run migrations during deploy before starting the app.

## API Documentation
- Swagger UI: `http://localhost:5000/api/docs`
- Raw spec: `http://localhost:5000/api/docs.json`
- Source: `backend/docs/openapi.yaml` (kept in repo for versioned docs). Update the spec when routes change.

## Feature Map (routing overview)
- Auth: `/api/auth/*` (login, me, logout).
- Admin: `/api/admin/*` (users, hospitals, doctors, patients).
- Hospital: `/api/hospital/*` (admissions, staff, nearby/search, dashboards).
- Ambulances & Drivers: `/api/ambulances`, `/api/drivers` (availability lists).
- Trips: `/api/trips/*` plus aliases `/api/trip/*` (create, status, GPS, complete, share payload).
- Tracking: `/api/track/{token}` (public signed payload).
- Doctor workspace: `/api/doctor/*` (patients, vitals, medicines, reports).
- Medicines: `/api/medicine/*`.
- Places & Maps: `/api/places/*`, `/api/maps/route`.
- Health: `/api/health`, `/`.

## Logging & Monitoring
- Access logs via Morgan (dev: `dev` format, prod: `combined`) streaming into Winston.
- Application logs are structured JSON-ready via Winston; hook sinks (CloudWatch, ELK) as needed.
- Rate limiting enabled on `/api/*`; adjust via `RATE_LIMIT_*` envs in `src/middlewares/rateLimiter.js`.

## Security Notes
- Helmet enabled by default.
- CORS restricted to configured origins; localhost/LAN allowed in dev.
- HTTPS enforcement toggle (`REQUIRE_HTTPS`) for production behind TLS terminator.
- Auth via Bearer tokens and HTTP-only cookies; keep `JWT_SECRET` strong and rotate periodically.

## Useful Paths
- Express entrypoint: `backend/server.js`
- App wiring: `backend/src/app.js`
- Routes: `backend/src/routes/`
- Controllers: `backend/src/controllers/`
- Models: `backend/src/models/`
- Middlewares: `backend/src/middlewares/`
- Config: `backend/src/config/`
- Docs: `backend/docs/openapi.yaml`

## Deployment Checklist
- [ ] Set all required env vars (DB, JWT, TLS/HTTPS, providers).
- [ ] Run migrations & seeds.
- [ ] Point health checks to `/api/health`.
- [ ] Ensure CORS/COOKIE_DOMAIN match your frontend host.
- [ ] Enable HTTPS enforcement and secure cookies in production.
- [ ] Configure log shipping/rotation.

