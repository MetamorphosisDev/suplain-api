-- Revert order status constraints (remove 'cancelled')

-- 1. Revert orders table
ALTER TABLE orders
DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders
ADD CONSTRAINT orders_status_check
CHECK (status IN (
    'pending',
    'confirmed',
    'rejected',
    'completed'
));

-- 2. Revert order_status_histories table
ALTER TABLE order_status_histories
DROP CONSTRAINT IF EXISTS order_status_histories_previous_status_check;

ALTER TABLE order_status_histories
ADD CONSTRAINT order_status_histories_previous_status_check
CHECK (previous_status IS NULL OR previous_status IN (
    'pending',
    'confirmed',
    'rejected',
    'completed'
));

ALTER TABLE order_status_histories
DROP CONSTRAINT IF EXISTS order_status_histories_new_status_check;

ALTER TABLE order_status_histories
ADD CONSTRAINT order_status_histories_new_status_check
CHECK (new_status IN (
    'pending',
    'confirmed',
    'rejected',
    'completed'
));