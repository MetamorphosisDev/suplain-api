-- users - Semua pengguna
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Informasi pribadi
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    birth_date DATE,

    -- Role pengguna
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('owner', 'supplier')),

    -- Informasi alamat
    address TEXT,
    village VARCHAR(100),
    district VARCHAR(100),
    city VARCHAR(100) DEFAULT 'Depok',
    province VARCHAR(100) DEFAULT 'Jawa Barat',
    postal_code VARCHAR(10),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON users(role);

CREATE INDEX idx_users_district
    ON users(district);

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();