-- business_information - UMKM dan Pemasok
CREATE TABLE business_information (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    business_id UUID NOT NULL UNIQUE
        REFERENCES business_profiles(id) ON DELETE CASCADE,

    -- Informasi
    business_story TEXT,
    business_field VARCHAR(100),
    main_products TEXT,

    established_year SMALLINT,
    average_monthly_revenue BIGINT,
    employee_count INTEGER,

    business_goals TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (established_year IS NULL OR established_year >= 1900),
    CHECK (average_monthly_revenue IS NULL OR average_monthly_revenue >= 0),
    CHECK (employee_count IS NULL OR employee_count >= 0)
);

CREATE INDEX idx_business_information_business_id
    ON business_information(business_id);

CREATE TRIGGER trg_business_information_updated_at
BEFORE UPDATE ON business_information
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
