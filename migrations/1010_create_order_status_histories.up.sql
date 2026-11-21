-- history order - UMKM dan Pemasok
CREATE TABLE order_status_histories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    previous_status VARCHAR(20)
        CHECK (previous_status IS NULL OR previous_status IN (
            'pending',
            'confirmed',
            'rejected',
            'completed',
            'cancelled'
        )),

    new_status VARCHAR(20) NOT NULL
        CHECK (new_status IN (
            'pending',
            'confirmed',
            'rejected',
            'completed',
            'cancelled'
        )),

    changed_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index riwayat status pesanan
CREATE INDEX idx_order_status_history
    ON order_status_histories(order_id, created_at DESC);
