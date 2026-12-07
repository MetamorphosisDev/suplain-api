DROP INDEX IF EXISTS idx_payments_payment_method;

ALTER TABLE payments
    DROP COLUMN IF EXISTS payment_method;
