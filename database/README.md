# Database Setup

## Quick Setup (Recommended)

Run the dump on a fresh PostgreSQL 15+ instance to get the full schema + seed data in one step.

### 1. Create the database and user

Connect as a superuser (`postgres`) and run:

```sql
CREATE USER form_engine_user WITH PASSWORD 'form_engine_pass';
CREATE DATABASE form_engine_db OWNER form_engine_user;
GRANT ALL PRIVILEGES ON DATABASE form_engine_db TO form_engine_user;
```

### 2. Restore the dump

```bash
# Linux / macOS
psql -h localhost -U form_engine_user -d form_engine_db -f dump.sql

# Windows (PowerShell) — adjust path as needed
$env:PGPASSWORD = "form_engine_pass"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h localhost -U form_engine_user -d form_engine_db -f dump.sql
```

That is all. The dump includes:
- All tables (users, forms, form_submissions, field_options_cache, flyway_schema_history)
- All functions and triggers
- Admin seed user (email: `admin@formengine.local` / password: `Admin@1234`)
- Any forms or submissions saved during development

## Alternative: Let Flyway auto-migrate

If you prefer a clean database (no dev data), skip the dump and just start the backend.
Flyway will automatically apply V1 (schema) and V2 (admin seed) on first boot.

```bash
cd backend
./mvnw spring-boot:run   # or mvnw.cmd on Windows
```

## Connection details

| Setting  | Value            |
|----------|------------------|
| Host     | localhost        |
| Port     | 5432             |
| Database | form_engine_db   |
| Username | form_engine_user |
| Password | form_engine_pass |
