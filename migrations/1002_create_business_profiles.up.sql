
CREATE TABLE business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,

    -- Informasi usaha
    business_name VARCHAR(100) NOT NULL,
    business_description VARCHAR(500),
    business_type VARCHAR(50),
    business_category VARCHAR(50),
    established_date DATE,

    -- Informasi kontak
    business_email VARCHAR(100),
    business_phone VARCHAR(15),
    website_url VARCHAR(255),

    -- Foto dan identitas usaha
    business_logo_url VARCHAR(255),
    business_image_url VARCHAR(255),

    -- Alamat usaha
    business_address VARCHAR(255) NOT NULL,
    village VARCHAR(50),
    district VARCHAR(50),
    city VARCHAR(50) NOT NULL DEFAULT 'Depok',
    province VARCHAR(50) NOT NULL DEFAULT 'Jawa Barat',
    postal_code VARCHAR(5),

    -- Status profil
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index profil usaha
CREATE INDEX idx_business_profiles_district
    ON business_profiles(district);

-- Trigger updated_at
CREATE TRIGGER trg_business_profiles_updated_at
BEFORE UPDATE ON business_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
