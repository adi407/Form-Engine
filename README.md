# Dynamic Form Engine

A production-grade dynamic form builder and renderer. Build forms visually with drag-and-drop, configure validation and conditional logic, and embed them anywhere.

**Stack:** Angular 17 · Spring Boot 3 · PostgreSQL 15 · JWT Auth

> **Product direction:** Generic Form SaaS. NCLT case filing is the reference production form.
> See [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) for decisions and architecture.

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Java | 17+ | [Adoptium](https://adoptium.net/) recommended |
| Maven | 3.9+ | Or use the included `mvnw` wrapper |
| Node.js | 18+ | LTS recommended |
| npm | 9+ | Bundled with Node |
| PostgreSQL | 15+ | Must be running before starting backend |

---

## 1 — Database Setup

**Option A — Docker (recommended):**

```bash
docker compose up -d
```

**Option B — Manual setup.** Connect as a superuser and run:

```sql
CREATE USER form_engine_user WITH PASSWORD 'form_engine_pass';
CREATE DATABASE form_engine_db OWNER form_engine_user;
GRANT ALL PRIVILEGES ON DATABASE form_engine_db TO form_engine_user;
```

> Schema is managed by **Flyway** — migrations run automatically on backend startup. You do not need to create tables manually.

**Default connection settings** (configured in `backend/src/main/resources/application.yml`):

| Property | Value |
|----------|-------|
| Host | `localhost` |
| Port | `5432` |
| Database | `form_engine_db` |
| Username | `form_engine_user` |
| Password | `form_engine_pass` |

To use different credentials, edit `application.yml` or set environment variables:

```bash
DB_URL=jdbc:postgresql://localhost:5432/form_engine_db
DB_USERNAME=form_engine_user
DB_PASSWORD=form_engine_pass
```

### Optional: TribunalDB (Masters API)

For demo forms with tribunal dependent dropdowns (`/api/masters/*`), a separate PostgreSQL database `tribunalDB` must exist locally. It is **not** created by docker-compose.

- Data dictionary: [database/tribunalDB-data-dictionary.md](database/tribunalDB-data-dictionary.md)
- Connection config: `backend/src/main/java/com/formengine/masters/TribunalDbConfig.java`

---

## 2 — Backend (Spring Boot)

```bash
cd backend
./mvnw spring-boot:run
# Windows:
mvnw.cmd spring-boot:run
```

The API starts at **http://localhost:8080**.

To build a JAR instead:

```bash
./mvnw clean package -DskipTests
java -jar target/form-engine-*.jar
```

### Environment Variables (optional overrides)

| Variable | Default | Description |
|----------|---------|-------------|
| `SERVER_PORT` | `8080` | HTTP port |
| `DB_URL` | see above | JDBC URL |
| `DB_USERNAME` | `form_engine_user` | DB user |
| `DB_PASSWORD` | `form_engine_pass` | DB password |
| `JWT_SECRET` | (in yml) | HS512 secret — change in production |

---

## 3 — Frontend (Angular)

```bash
cd frontend
npm install
npm start
```

The app starts at **http://localhost:4200**.

To build for production:

```bash
npm run build
# Output: frontend/dist/
```

---

## 4 — Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@formengine.local` | `Admin@1234` |

> Created by the Flyway seed migration (`V2__seed_admin.sql`). Change the password after first login.

---

## 5 — Project Structure

```
Form Engine/
├── docs/
│   └── PROJECT_CONTEXT.md          # Product decisions & architecture
├── backend/                        # Spring Boot API
│   ├── src/main/java/
│   │   └── com/formengine/
│   │       ├── auth/               # JWT auth, login, register
│   │       ├── form/               # Form CRUD, schema storage
│   │       └── config/             # Security, CORS, Flyway
│   └── src/main/resources/
│       ├── application.yml
│       └── db/migration/           # Flyway SQL migrations
│           ├── V1__init_schema.sql
│           └── V2__seed_admin.sql
│
└── frontend/                       # Angular 17 SPA
    └── src/app/
        ├── core/
        │   ├── auth/               # AuthService, guards, interceptors
        │   └── interceptors/       # JWT attachment, error handling
        ├── form-engine/
        │   ├── builder/            # Drag-and-drop form builder
        │   │   ├── form-builder.component.ts
        │   │   ├── builder-field-palette.component.ts
        │   │   └── builder-properties-panel.component.ts
        │   ├── engine/             # Schema models, state, validation
        │   │   ├── form-schema.models.ts
        │   │   ├── form-state.service.ts
        │   │   └── form-engine.service.ts
        │   └── layout/             # Runtime renderer
        │       ├── form-renderer.component.ts
        │       ├── grid-layout.component.ts
        │       └── field-renderer.component.ts
        └── pages/
            ├── login/
            ├── register/
            └── builder/            # Builder page shell (sidebar layout)
```

---

## 6 — Key Features

- **Drag-and-drop builder** — 32 field types across Basic, Choice, Date/Time, Upload, Advanced, and Layout categories
- **Visual column picker** — Full / ¾ / ½ / ¼ width per field with block diagram preview
- **Conditional logic** — Show/hide fields based on other field values
- **API-driven dropdowns** — Country → State → City dependency chains, configurable at runtime
- **Live preview** — Desktop / Tablet / Mobile frames with instant refresh
- **Export** — JSON schema, shareable URL (base64), embed code (iframe), Angular snippet
- **Per-form submit config** — Custom endpoint, HTTP method (POST/PUT/PATCH), custom headers
- **JWT authentication** — Session persists across page refresh via `localStorage`
- **Role-based access** — `ADMIN` and `USER` roles, guarded routes

---

## 7 — API Overview

All endpoints are prefixed with `/api`.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/auth/register` | Public | Create account |
| POST | `/auth/login` | Public | Get JWT token |
| GET | `/auth/me` | Bearer | Current user profile |
| GET | `/forms` | Bearer | List all forms |
| POST | `/forms` | Bearer | Create form |
| GET | `/forms/{id}` | Bearer | Get form by ID |
| PUT | `/forms/{id}` | Bearer | Update form |
| DELETE | `/forms/{id}` | Bearer | Delete form |
| POST | `/forms/{id}/submit` | Public | Submit form response |

---

## 8 — Troubleshooting

**Backend won't start — "relation does not exist"**
→ Flyway migration failed. Check DB credentials and that the `form_engine_db` database exists.

**Login fails with 401 after running migrations**
→ The BCrypt hash in `V2__seed_admin.sql` must match `Admin@1234`. Regenerate if needed:
```python
import bcrypt
print(bcrypt.hashpw(b'Admin@1234', bcrypt.gensalt(12)).decode())
```

**Frontend shows blank page**
→ Ensure the backend is running on port 8080 before navigating. Check browser console for CORS errors.

**Port already in use**
```powershell
# Windows — find and kill process on a port
Get-NetTCPConnection -LocalPort 8080 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
Get-NetTCPConnection -LocalPort 4200 | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

**Angular CDK drag-and-drop not working**
→ Ensure `@angular/cdk` version matches `@angular/core`. Run `npm install` to sync.
