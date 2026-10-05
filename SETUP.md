# Dynamic Form Engine — Setup Guide

> See also [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) for product direction and architecture decisions.

## Prerequisites

| Tool          | Version  | Install                              |
|---------------|----------|--------------------------------------|
| Java          | 17+      | https://adoptium.net                 |
| Maven         | 3.9+     | https://maven.apache.org             |
| Node.js       | 20+      | https://nodejs.org                   |
| Angular CLI   | 17+      | `npm install -g @angular/cli`        |
| Docker        | 24+      | https://www.docker.com               |
| Docker Compose| 2.x      | bundled with Docker Desktop          |

---

## Step 1 — Start Database (PostgreSQL + pgAdmin)

```bash
docker compose up -d
```

- PostgreSQL is available at `localhost:5432`
  - DB: `form_engine_db`
  - User: `form_engine_user`
  - Password: `form_engine_pass`
- pgAdmin UI at `http://localhost:5050`
  - Email: `admin@formengine.local`
  - Password: `admin123`

### Optional: TribunalDB (Masters API)

Demo forms and `/api/masters/*` require a separate local database `tribunalDB`.
See [database/tribunalDB-data-dictionary.md](database/tribunalDB-data-dictionary.md).
Not included in docker-compose.

---

## Step 2 — Start the Backend (Spring Boot)

```bash
cd backend
mvn spring-boot:run
```

- Flyway runs all migrations automatically on first start.
- API available at `http://localhost:8080/api`
- Swagger (if added): `http://localhost:8080/swagger-ui.html`

---

## Step 3 — Start the Frontend (Angular)

```bash
cd frontend
npm install
npm start
```

- App available at `http://localhost:4200`
- All `/api` requests are proxied to `http://localhost:8080` (no CORS issues)

---

## Default Admin Credentials

| Field    | Value                     |
|----------|---------------------------|
| Email    | `admin@formengine.local`  |
| Password | `Admin@1234`              |

---

## Architecture

```
browser (4200)  →  Angular SPA
                      ↓  /api/*  (proxy → 8080)
                   Spring Boot REST API
                      ↓
              form_engine_db (5432)
                      ↓  (optional, read-only)
                 tribunalDB (5432)
```

---

## Key URLs

| Page              | URL                                        |
|-------------------|--------------------------------------------|
| Login             | http://localhost:4200/login                |
| Form Builder      | http://localhost:4200/builder              |
| Run a Form        | http://localhost:4200/forms/:slug          |
| View Responses    | http://localhost:4200/responses/:formId    |

---

## API Endpoints Summary

### Auth
```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
```

### Forms (ADMIN only)
```
POST   /api/forms
GET    /api/forms               (paginated)
GET    /api/forms/:id
GET    /api/forms/slug/:slug    (PUBLIC — published only)
PUT    /api/forms/:id
PATCH  /api/forms/:id/status
DELETE /api/forms/:id
POST   /api/forms/validate-schema
GET    /api/forms/:id/export
```

### Submissions
```
POST   /api/submissions/:formId
GET    /api/submissions/:formId    (ADMIN)
GET    /api/submissions/:formId/:id
PATCH  /api/submissions/:id/status
```

### Options & Validation
```
GET    /api/options/:formId/:fieldId?parentValue=X
POST   /api/validate/:formId/:fieldId
```

---

## Form Schema Example

```json
{
  "id": "contact-form",
  "version": "1.0",
  "layout": "single-page",
  "fields": [
    {
      "id": "name",
      "type": "text",
      "label": "Full Name",
      "validations": { "required": true, "minLength": 2 },
      "layout": { "column": 2 }
    },
    {
      "id": "email",
      "type": "email",
      "label": "Email Address",
      "validations": { "required": true, "email": true },
      "layout": { "column": 2 }
    },
    {
      "id": "message",
      "type": "textarea",
      "label": "Message",
      "validations": { "required": true, "maxLength": 500 },
      "layout": { "column": "full" }
    }
  ],
  "submitConfig": {
    "label": "Send Message",
    "successMessage": "Thank you! We'll be in touch soon."
  }
}
```
