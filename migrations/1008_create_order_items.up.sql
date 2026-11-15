-- order item - UMKM: mengorder dan Pemasok: menerima
CREATE TABLE order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    product_code VARCHAR(20)
        REFERENCES products(code) ON DELETE SET NULL,

    -- Snapshot informasi produk saat dipesan
    product_name VARCHAR(150) NOT NULL,
    unit_name VARCHAR(50) NOT NULL,
    unit_price BIGINT NOT NULL CHECK (unit_price >= 0),

    -- Jumlah dan subtotal
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    subtotal BIGINT NOT NULL CHECK (subtotal >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (subtotal = ROUND(unit_price * quantity)),

    UNIQUE (order_id, product_code)
);

-- Index detail pesanan
CREATE INDEX idx_order_items_order ON order_items(order_id);

CREATE INDEX idx_order_items_product ON order_items(product_code);
