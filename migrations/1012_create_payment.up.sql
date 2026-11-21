CREATE TABLE payments (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL UNIQUE
        REFERENCES orders(id) ON DELETE RESTRICT,

    amount BIGINT NOT NULL CHECK (amount > 0),

    midtrans_order_id VARCHAR(100) NOT NULL UNIQUE,
    snap_token TEXT,
    redirect_url TEXT,
    transaction_id VARCHAR(100),

    payment_status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (
            payment_status IN (
                'pending',
                'paid',
                'rejected',
                'expired'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);