-- Fix order status constraints to include 'cancelled'

-- 1. Fix orders table status CHECK constraint
ALTER TABLE orders
DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders
ADD CONSTRAINT orders_status_check
CHECK (status IN (
    'pending',
    'confirmed',
    'rejected',
    'completed',
    'cancelled'
));

-- 2. Fix order_status_histories table previous_status CHECK constraint
ALTER TABLE order_status_histories
DROP CONSTRAINT IF EXISTS order_status_histories_previous_status_check;

ALTER TABLE order_status_histories
ADD CONSTRAINT order_status_histories_previous_status_check
CHECK (previous_status IS NULL OR previous_status IN (
    'pending',
    'confirmed',
    'rejected',
    'completed',
    'cancelled'
));

-- 3. Fix order_status_histories table new_status CHECK constraint
ALTER TABLE order_status_histories
DROP CONSTRAINT IF EXISTS order_status_histories_new_status_check;

ALTER TABLE order_status_histories
ADD CONSTRAINT order_status_histories_new_status_check
CHECK (new_status IN (
    'pending',
    'confirmed',
    'rejected',
    'completed',
    'cancelled'
));