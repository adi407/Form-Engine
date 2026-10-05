# Form Engine — Project Context

> Living document for product direction, architecture decisions, and setup facts.
> Last updated: 2026-07-17

---

## Product Vision

**Generic Form SaaS** — a platform where admins build forms visually, publish them, collect submissions, and optionally forward data to external systems.

NCLT case filing is the **reference production form** (5-step wizard). Tribunal master-data forms are **demo/reference** implementations showing API-driven dependent dropdowns.

---

## Decisions Log

| Date | Decision |
|------|----------|
| 2026-07-07 | Product = generic Form SaaS, not tribunal-only |
| 2026-07-07 | Target production form = NCLT wizard schema |
| 2026-07-07 | Submissions = both internal DB + external API (`submitConfig.apiEndpoint`) |
| 2026-07-07 | `tribunalDB` = optional secondary DB for masters demo; runs separately from docker-compose |
| 2026-07-16 | Production host: `e-commcourt.gov.in/formengine/` (subpath deploy) |
| 2026-07-16 | Backend Docker: container `form-engine-backend`, internal `:8080`, host map `:8310` |
| 2026-07-16 | Flyway uses primary `SPRING_DATASOURCE_*` (no separate hardcoded flyway URL) |
| 2026-07-16 | TribunalDB / `/api/masters/*` disabled by default (`app.tribunal.enabled=false`) |
| 2026-07-16 | Config via env vars — no JAR rebuild needed for DB/JWT/CORS changes |

---

## Architecture

```
Browser (Angular :4200)
    ↓ /api/*
Spring Boot (:8080)
    ├── form_engine_db  (primary — Flyway)
    └── tribunalDB      (secondary — read-only masters)
```

### Primary DB (`form_engine_db`)
- `users`, `forms`, `form_submissions`, `field_options_cache`
- Created by `docker compose up -d` or manual SQL
- Migrations: `backend/src/main/resources/db/migration/`

### Secondary DB (`tribunalDB`) — optional
- Legal master tables (tribunals, acts, sections, states, pincodes, etc.)
- Documented in `database/tribunalDB-data-dictionary.md`
- **Disabled by default** in production (`app.tribunal.enabled=false`)
- Enable with env: `APP_TRIBUNAL_ENABLED=true`, `APP_TRIBUNAL_DATASOURCE_URL`, etc.
- Config: `TribunalDbConfig.java` + `AppProperties.Tribunal`
- **Not** provisioned by docker-compose — must exist locally if enabled

---

## Production Deployment (NCLT / e-commcourt.gov.in)

### Live URLs
| Item | Value |
|------|-------|
| Frontend | `https://e-commcourt.gov.in/formengine/` |
| Login | `.../formengine/login` (no credentials on screen) |
| Demo creds | `.../formengine/x-demo` (PIN-protected) |
| API (browser) | `https://e-commcourt.gov.in/api/` (must be nginx-proxied) |
| Backend (host) | `http://127.0.0.1:8310/api/` |
| Backend (Docker internal) | `http://form-engine-backend:8080/api/` |

### Frontend build (subpath)
```bash
cd frontend
npm run build:prod -- --base-href /formengine/
```
- `environment.prod.ts`: `apiUrl: '/api'` (same-origin; nginx proxies `/api` → backend)
- Deploy output: `deploy/frontend/` or `dist/form-engine-frontend/browser/`

### Backend env vars (Docker)
```
SPRING_DATASOURCE_URL=jdbc:postgresql://<db-host>:5433/form_engine_db
SPRING_DATASOURCE_USERNAME=form_engine_user
SPRING_DATASOURCE_PASSWORD=form_engine_pass
APP_JWT_SECRET=<production-secret>
APP_CORS_ALLOWED_ORIGINS_0=https://e-commcourt.gov.in
SERVER_PORT=8080
APP_TRIBUNAL_ENABLED=false
```

### nginx requirements
Browser login POSTs to `https://e-commcourt.gov.in/api/auth/login`.  
If nginx/WAF does not proxy `/api/` to the backend, login returns **HTML 403** (not JSON) even with HTTP 200.

**Docker nginx (same network as backend):**
```nginx
location /api/ {
    proxy_pass http://form-engine-backend:8080/api/;
}
location /formengine/ {
    alias /usr/share/nginx/html/;
    try_files $uri $uri/ @formengine_fallback;
}
```

**Host nginx:**
```nginx
proxy_pass http://127.0.0.1:8310/api/;
```

### Deployment troubleshooting (learned 2026-07-16)
| Symptom | Cause | Fix |
|---------|-------|-----|
| HTML 403 on login, status 200 | Outer nginx/WAF blocks `/api` | Add `/api/` proxy on **public-facing** server (164.100.59.182) |
| Flyway connects to localhost:5432 | Old JAR had hardcoded `spring.flyway.url` | Use latest JAR; set `SPRING_DATASOURCE_*` only |
| Startup fails on TribunalHikariPool | tribunalDB not available | Set `APP_TRIBUNAL_ENABLED=false` (default in latest JAR) |
| `curl localhost:8310` works, browser fails | Frontend/nginx gap, not backend | Fix nginx proxy; frontend does not call :8310 directly |
| `curl https://e-commcourt.gov.in` refused from app server | Public URL served by different front proxy | Test nginx locally; fix outer proxy config |

### Verify backend
```bash
curl -X POST http://127.0.0.1:8310/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@formengine.local","password":"Admin@1234"}'
# Expected: JSON with "token"
```

See also: `deploy/DEPLOY.md`, `deploy/nginx-formengine.conf`

---

## Canonical Credentials

| Item | Value |
|------|-------|
| Admin email | `admin@formengine.local` |
| Admin password | `Admin@1234` |
| Demo creds page (dev) | `/x-demo` — PIN-protected; not shown on `/login` |
| DB name | `form_engine_db` |
| DB user | `form_engine_user` |
| DB password | `form_engine_pass` |

---

## Key Schemas

| File | Purpose |
|------|---------|
| `nclt-case-filing.wizard.schema.json` | **Production target** — 5-step NCLT e-filing |
| `nclt-case-filing.single-page.schema.json` | Single-page variant |
| `frontend/.../case-filing.schema.json` | Tribunal demo with masters API |
| `frontend/.../defendant-details.schema.json` | Defendant details demo |

---

## Submission Flow (Target)

1. User submits form in `/forms/:slug`
2. Validate client-side → optional server validation per field
3. **Always** persist to `POST /api/submissions/{formId}`
4. **If configured**, also POST to `submitConfig.apiEndpoint` (external tribunal/backend)
5. Show success from `submitConfig.successMessage`

---

## Documentation Index

| File | Contents |
|------|----------|
| [README.md](../README.md) | Quick start, features, API |
| [SETUP.md](../SETUP.md) | Docker setup, full API reference |
| [database/README.md](../database/README.md) | DB restore / Flyway |
| [database/tribunalDB-data-dictionary.md](../database/tribunalDB-data-dictionary.md) | Masters tables + API |
| [.cursor/rules/project-context.mdc](../.cursor/rules/project-context.mdc) | AI agent memory |

---

## Open Items

- [ ] Wire form-runner to call `/api/submissions/{formId}` on submit (dual-write with external endpoint)
- [ ] Promote NCLT wizard schema into builder demo templates
- [x] Externalize `TribunalDbConfig` credentials + make optional (`app.tribunal.enabled`)
- [x] Remove hardcoded Flyway URL from `application.yml`
- [ ] Fix nginx `/api/` proxy on public-facing server for e-commcourt.gov.in (deployment team)
- [ ] Add tribunalDB setup section to docker-compose or separate compose file
