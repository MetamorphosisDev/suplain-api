-- product stock perpindahan - Pemasok
CREATE TABLE product_stock_movements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    product_code VARCHAR(20) NOT NULL
        REFERENCES products(code) ON DELETE RESTRICT,

    movement_type VARCHAR(20) NOT NULL
        CHECK (movement_type IN (
            'initial',
            'restock',
            'adjustment',
            'order',
            'cancellation'
        )),

    quantity_change NUMERIC(12,3) NOT NULL
        CHECK (quantity_change <> 0),

    stock_before NUMERIC(12,3) NOT NULL
        CHECK (stock_before >= 0),

    stock_after NUMERIC(12,3) NOT NULL
        CHECK (stock_after >= 0),

    order_id BIGINT
        REFERENCES orders(id) ON DELETE SET NULL,

    note TEXT,

    created_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (stock_after = stock_before + quantity_change)
);

-- Index riwayat stok
CREATE INDEX idx_stock_movements_product
    ON product_stock_movements(product_code, created_at DESC);

CREATE INDEX idx_stock_movements_order ON product_stock_movements(order_id);
