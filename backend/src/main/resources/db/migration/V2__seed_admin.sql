-- ============================================================
-- V2__seed_admin.sql
-- Seed default admin user
-- email:    admin@formengine.local
-- password: Admin@1234  (BCrypt hash below)
-- ============================================================

INSERT INTO users (id, email, password_hash, role, created_at)
VALUES (
    gen_random_uuid(),
    'admin@formengine.local',
    '$2b$12$mq.zgiZvhOgoFlsnbAIlb.mG6OBgOdoZlNDhY9v9NJxn.fxyMb2uq',
    'ADMIN',
    NOW()
)
ON CONFLICT (email) DO NOTHING;
