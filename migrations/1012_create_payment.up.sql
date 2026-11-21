CREATE TABLE payments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,

    midtrans_order_id VARCHAR(50) NOT NULL UNIQUE,
    transaction_id VARCHAR(100),

    snap_token TEXT,
    redirect_url TEXT,

    amount BIGINT NOT NULL CHECK (amount > 0),

    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            payment_status IN (
                'pending',
                'paid',
                'failed',
                'expired',
                'cancelled',
                'refunded'
            )
        ),

    payment_type VARCHAR(50),
    transaction_status VARCHAR(50),

    paid_at TIMESTAMPTZ,
    expired_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);