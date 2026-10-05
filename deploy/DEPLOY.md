# Form Engine — Production Deployment

This folder contains ready-to-deploy artifacts:

| Artifact | Path |
|----------|------|
| Backend JAR | `backend/form-engine-backend-1.0.0.jar` |
| Frontend static files | `frontend/` (serve as SPA) |

---

## Prerequisites

- **Java 17+** (to run the JAR)
- **PostgreSQL 15+** with database `form_engine_db`
- **Web server** (nginx, IIS, or Apache) to serve the frontend and reverse-proxy `/api` to the backend

Default admin login after first migration (not displayed on the login page; see `/x-demo` for internal reference):

| Field | Value |
|-------|-------|
| Email | `admin@formengine.local` |
| Password | `Admin@1234` |

---

## 1. Database

Create PostgreSQL database and user (or use `docker compose up -d` from the project root):

```
DB name:     form_engine_db
User:        form_engine_user
Password:    form_engine_pass
```

Flyway migrations run automatically when the backend starts.

---

## 2. Start the backend

### Windows

```bat
start-backend.bat
```

### Linux / macOS

```bash
chmod +x start-backend.sh
./start-backend.sh
```

### Manual (any OS)

```bash
java -jar backend/form-engine-backend-1.0.0.jar
```

The API listens on **port 8080** at `/api/*`.

### Production environment variables

Override defaults via environment variables before starting:

| Variable | Example | Purpose |
|----------|---------|---------|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://db-host:5432/form_engine_db` | Primary database (Flyway uses this too) |
| `SPRING_DATASOURCE_USERNAME` | `form_engine_user` | DB user |
| `SPRING_DATASOURCE_PASSWORD` | `your-secure-password` | DB password |
| `APP_JWT_SECRET` | `your-256-bit-secret` | JWT signing key (**change in production**) |
| `APP_CORS_ALLOWED_ORIGINS_0` | `https://e-commcourt.gov.in` | Allowed frontend origin |
| `SERVER_PORT` | `8080` | Backend port (Docker internal; map to 8310 on host) |
| `APP_TRIBUNAL_ENABLED` | `false` | Disable optional tribunalDB masters API |

Copy `.env.example` to `.env` and edit values, then load them before starting.

**Note:** Flyway uses `SPRING_DATASOURCE_*` — do not set separate `SPRING_FLYWAY_*` vars on current JAR.

---

## 3. Serve the frontend

The production build expects the API at **`/api`** on the same host (see `environment.prod.ts`).

### NCLT production (subpath deploy)

```bash
cd frontend
npm run build:prod -- --base-href /formengine/
```

| Setting | Value |
|---------|-------|
| App URL | `https://e-commcourt.gov.in/formengine/` |
| API URL (browser) | `https://e-commcourt.gov.in/api/` |
| Backend (host) | `http://127.0.0.1:8310/api/` |

See `nginx-formengine.conf` for full nginx example.

### Option A — nginx (recommended)

1. Copy `nginx.conf.example` and adjust `server_name` and paths.
2. Point `root` to the `frontend/` folder in this deploy package.
3. Reload nginx.

```
https://yourdomain.com/       → Angular SPA (frontend/)
https://yourdomain.com/api/   → proxy → http://127.0.0.1:8080/api/
```

### Option B — Separate hosts

If frontend and backend are on different domains, you must:

1. Set `APP_CORS_ALLOWED_ORIGINS_0` to your frontend URL.
2. Rebuild the frontend with `apiUrl` pointing to the backend URL, or use a reverse proxy.

---

## 4. Verify deployment

1. **Backend direct** (on server):
   ```bash
   curl -X POST http://127.0.0.1:8310/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@formengine.local","password":"Admin@1234"}'
   ```
   Expected: JSON with `"token"`.

2. Open `https://e-commcourt.gov.in/formengine/login` — login page loads.

3. Login in browser — Network tab should show `POST /api/auth/login` returning **JSON** (not HTML 403).

4. Create a form in the builder and save.

### Troubleshooting login (403 HTML, status 200)

| Check | Command / action |
|-------|------------------|
| Backend up? | `curl http://127.0.0.1:8310/api/auth/login` (POST with JSON body) |
| nginx proxying `/api`? | Must exist on **public-facing** server, not just inner Docker nginx |
| Docker nginx | `proxy_pass http://form-engine-backend:8080/api/;` (same Docker network) |
| Host nginx | `proxy_pass http://127.0.0.1:8310/api/;` |
| Frontend config | `apiUrl: '/api'`, `base href="/formengine/"` — no code change needed if proxy works |

---

## Folder layout on server (example)

```
/opt/form-engine/
├── backend/
│   └── form-engine-backend-1.0.0.jar
├── frontend/
│   ├── index.html
│   ├── main-*.js
│   └── ...
├── .env
├── start-backend.sh
└── DEPLOY.md
```

---

## Rebuilding artifacts

From the project root:

```bash
# Backend
cd backend
./mvnw.cmd package -DskipTests    # Windows
./mvnw package -DskipTests        # Linux/macOS

# Frontend
cd frontend
npm install
npm run build:prod -- --base-href /formengine/   # NCLT subpath
```

Copy outputs into this `deploy/` folder:

- `backend/target/form-engine-backend-1.0.0.jar` → `deploy/backend/`
- `frontend/dist/form-engine-frontend/*` → `deploy/frontend/`
