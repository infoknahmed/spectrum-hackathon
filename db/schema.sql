-- PostgreSQL schema for the FastAPI application

-- -------------------------------------------------------
-- Table: users
-- -------------------------------------------------------
-- Stores user account information.
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for email lookups (already unique, but explicit for clarity)
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- -------------------------------------------------------
-- Table: refresh_tokens
-- -------------------------------------------------------
-- Stores refresh tokens for session persistence.
-- Each user may have multiple refresh tokens (e.g., per device).
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_refresh_token_hash UNIQUE (token_hash)
);

-- Index for user-scoped refresh token lookups
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);

-- -------------------------------------------------------
-- Table: items
-- -------------------------------------------------------
-- Stores application items owned by users.
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    data JSONB,
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for user-scoped item lookups
CREATE INDEX IF NOT EXISTS idx_items_user_id ON items(user_id);

-- Index for item status filtering
CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);