-- business - UMKM dan Pemasok
CREATE TABLE business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,

    -- Informasi usaha
    business_name VARCHAR(150) NOT NULL,
    business_description TEXT,
    business_type VARCHAR(100),
    business_category VARCHAR(100),
    established_date DATE,

    -- Informasi kontak
    business_email VARCHAR(255),
    business_phone VARCHAR(20),
    website_url TEXT,

    -- Foto dan identitas usaha
    business_logo_url TEXT,
    business_image_url TEXT,

    -- Alamat usaha
    business_address TEXT NOT NULL,
    village VARCHAR(100),
    district VARCHAR(100),
    city VARCHAR(100) NOT NULL DEFAULT 'Depok',
    province VARCHAR(100) NOT NULL DEFAULT 'Jawa Barat',
    postal_code VARCHAR(10),

    -- Status profil
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index profil usaha
CREATE INDEX idx_business_profiles_district ON business_profiles(district);

-- Tabel profil usaha
CREATE TRIGGER trg_business_profiles_updated_at
BEFORE UPDATE ON business_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
