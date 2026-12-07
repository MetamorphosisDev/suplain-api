-- Tabel pengembalian dana (refund) - terkait dengan pembayaran melalui Midtrans
CREATE TABLE refunds (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    payment_id BIGINT NOT NULL
        REFERENCES payments(id) ON DELETE RESTRICT,

    merchant_refund_id VARCHAR(100) NOT NULL UNIQUE,
    midtrans_refund_id VARCHAR(100),

    amount BIGINT NOT NULL CHECK (amount > 0),
    reason TEXT,

    refund_status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (
            refund_status IN (
                'pending',
                'success',
                'failed'
            )
        ),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger updated_at
CREATE TRIGGER trg_refunds_updated_at
BEFORE UPDATE ON refunds
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- Index
CREATE INDEX idx_refunds_payment ON refunds(payment_id);
CREATE INDEX idx_refunds_status ON refunds(refund_status);
CREATE INDEX idx_refunds_merchant_refund_id ON refunds(merchant_refund_id);
