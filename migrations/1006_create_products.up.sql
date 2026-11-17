CREATE SEQUENCE IF NOT EXISTS public.product_code_seq
    START WITH 1
    INCREMENT BY 1;

-- Pemasok
CREATE TABLE products (
    code VARCHAR(20) PRIMARY KEY DEFAULT
        ('PR-' || LPAD(NEXTVAL('public.product_code_seq')::TEXT, 6, '0')),

    supplier_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    category_id BIGINT NOT NULL,
    unit_id SMALLINT NOT NULL
        REFERENCES product_units(id) ON DELETE RESTRICT,

    -- Informasi produk
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price BIGINT NOT NULL CHECK (price >= 0),

    -- Informasi stok
    stock NUMERIC(12,3) NOT NULL DEFAULT 0
        CHECK (stock >= 0),

    minimum_order_quantity NUMERIC(12,3) NOT NULL DEFAULT 1
        CHECK (minimum_order_quantity > 0),

    -- Foto dan status produk
    image_url TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (supplier_id, name),
    UNIQUE (code, supplier_id),

    FOREIGN KEY (category_id, supplier_id)
        REFERENCES categories(id, supplier_id)
        ON DELETE RESTRICT
);

-- Index produk
CREATE INDEX idx_products_supplier ON products(supplier_id);

CREATE INDEX idx_products_category ON products(category_id);

CREATE INDEX idx_products_available
    ON products(category_id, name)
    WHERE is_active = TRUE AND is_available = TRUE;

-- Tabel produk
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
