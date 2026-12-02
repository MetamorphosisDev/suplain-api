CREATE SEQUENCE IF NOT EXISTS order_number_seq
    START WITH 1
    INCREMENT BY 1;

-- order_info - UMKM: mengorder dan Pemasok: menerima
CREATE TABLE orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_number VARCHAR(30) NOT NULL UNIQUE DEFAULT
        ('PO-' || LPAD(NEXTVAL('order_number_seq')::TEXT, 6, '0')),

    -- Pihak yang terlibat dalam pesanan
    buyer_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    supplier_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    -- Status pesanan
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'confirmed',
            'rejected',
            'completed',
            'cancelled'
        )),

    -- Informasi harga
    total_price BIGINT NOT NULL DEFAULT 0
        CHECK (total_price >= 0),

    notes TEXT,

    -- Waktu pesanan
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,

    CHECK (buyer_id <> supplier_id),

    UNIQUE (id, supplier_id)
);

-- Index pesanan
CREATE INDEX idx_orders_buyer ON orders(buyer_id, ordered_at DESC);

CREATE INDEX idx_orders_supplier ON orders(supplier_id, ordered_at DESC);

CREATE INDEX idx_orders_status ON orders(supplier_id, status);

-- Tabel pesanan
CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
