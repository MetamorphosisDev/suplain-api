CREATE TABLE business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,

    business_name VARCHAR(150) NOT NULL,
    business_description TEXT,
    business_category VARCHAR(100),
    established_date DATE,

    business_email VARCHAR(255),
    business_phone VARCHAR(20),
    alternative_phone VARCHAR(20),
    socialmedia_url TEXT,
    website_url TEXT,

    business_logo_url TEXT,
    business_image_url TEXT,

    -- Alamat
    business_address TEXT NOT NULL,
    village VARCHAR(100),
    district VARCHAR(100),
    city VARCHAR(100) NOT NULL DEFAULT 'Depok',
    province VARCHAR(100) NOT NULL DEFAULT 'Jawa Barat',
    postal_code VARCHAR(10),

    -- Informasi Operasional
    operating_days VARCHAR(100),
    opening_time TIME,
    closing_time TIME,

    -- Informasi Rekening Bank
    bank_name VARCHAR(50),
    bank_account_number VARCHAR(50),
    bank_account_holder VARCHAR(150),

    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index
CREATE INDEX idx_business_profiles_district
    ON business_profiles(district);

CREATE INDEX idx_business_profiles_category
    ON business_profiles(business_category);

CREATE INDEX idx_business_profiles_active
    ON business_profiles(is_active);

CREATE INDEX idx_business_profiles_verified
    ON business_profiles(is_verified);

-- Trigger updated_at
CREATE TRIGGER trg_business_profiles_updated_at
BEFORE UPDATE ON business_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();