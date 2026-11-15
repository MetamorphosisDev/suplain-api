-- Pemasok
CREATE TABLE categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    supplier_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (supplier_id, name),
    UNIQUE (id, supplier_id)
);

-- Index kategori
CREATE INDEX idx_categories_supplier ON categories(supplier_id);

-- Tabel kategori
CREATE TRIGGER trg_categories_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
