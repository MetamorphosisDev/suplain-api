
CREATE TABLE notifications (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id UUID NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,

    title VARCHAR(100) NOT NULL,
    message VARCHAR(500) NOT NULL,

    type VARCHAR(30) NOT NULL CHECK (
        type IN (
            'new_order',
            'order_confirmed',
            'order_rejected',
            'order_completed',
            'order_cancelled',
            'stock_update'
        )
    ),

    order_id BIGINT
        REFERENCES orders(id) ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_created
    ON notifications(user_id, created_at DESC);

CREATE INDEX idx_notifications_unread
    ON notifications(user_id, created_at DESC)