-- users - UMKM dan Pemasok
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),

    -- Role pengguna
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('owner', 'supplier')),

    -- Status akun
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMPTZ,

    -- Informasi login
    last_login_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pengguna
CREATE INDEX idx_users_role ON users(role);

-- Tabel pengguna
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
