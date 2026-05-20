-- ============================================================
-- V1__init_tables.sql
-- Initial schema: users, forms, form_submissions,
--                 field_options_cache
-- ============================================================

-- Enable pgcrypto for gen_random_uuid() (PG 13+ has it built-in)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────
-- Table: users
-- ─────────────────────────────────────────
CREATE TABLE users (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    email         VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(20)  NOT NULL DEFAULT 'USER'
                    CHECK (role IN ('ADMIN', 'USER')),
    created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users (email);

-- ─────────────────────────────────────────
-- Table: forms
-- ─────────────────────────────────────────
CREATE TABLE forms (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name         VARCHAR(255) NOT NULL,
    description  TEXT,
    slug         VARCHAR(255) UNIQUE NOT NULL,
    schema       JSONB        NOT NULL,
    status       VARCHAR(20)  NOT NULL DEFAULT 'DRAFT'
                   CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    created_by   UUID         REFERENCES users (id) ON DELETE SET NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_forms_slug        ON forms (slug);
CREATE INDEX idx_forms_status      ON forms (status);
CREATE INDEX idx_forms_created_by  ON forms (created_by);
CREATE INDEX idx_forms_schema      ON forms USING GIN (schema);

-- Auto-update updated_at on row modification
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_forms_updated_at
    BEFORE UPDATE ON forms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─────────────────────────────────────────
-- Table: form_submissions
-- ─────────────────────────────────────────
CREATE TABLE form_submissions (
    id            UUID      PRIMARY KEY DEFAULT gen_random_uuid(),
    form_id       UUID      NOT NULL REFERENCES forms (id) ON DELETE CASCADE,
    submitted_by  UUID      REFERENCES users (id) ON DELETE SET NULL,
    data          JSONB     NOT NULL,
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDING'
                    CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    submitted_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_submissions_form_id      ON form_submissions (form_id);
CREATE INDEX idx_submissions_submitted_by ON form_submissions (submitted_by);
CREATE INDEX idx_submissions_status       ON form_submissions (status);
CREATE INDEX idx_submissions_data         ON form_submissions USING GIN (data);

-- ─────────────────────────────────────────
-- Table: field_options_cache
-- ─────────────────────────────────────────
CREATE TABLE field_options_cache (
    id                UUID      PRIMARY KEY DEFAULT gen_random_uuid(),
    form_id           UUID      NOT NULL REFERENCES forms (id) ON DELETE CASCADE,
    field_id          VARCHAR(255) NOT NULL,
    depends_on_value  VARCHAR(500),
    options           JSONB     NOT NULL,
    cached_at         TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_field_options_cache_unique
    ON field_options_cache (form_id, field_id, depends_on_value)
    WHERE depends_on_value IS NOT NULL;

CREATE UNIQUE INDEX idx_field_options_cache_no_dep
    ON field_options_cache (form_id, field_id)
    WHERE depends_on_value IS NULL;

CREATE INDEX idx_field_options_cache_options
    ON field_options_cache USING GIN (options);
