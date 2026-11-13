
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE SEQUENCE product_code_seq START 1;
CREATE SEQUENCE store_code_seq START 1;

-- ACCOUNT INFORMATION
CREATE TABLE users (
    id VARCHAR(35) PRIMARY KEY DEFAULT (
        'US-' || encode(gen_random_bytes(16), 'hex')
    ),

    username VARCHAR(18) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,

    gender VARCHAR(10) NOT NULL DEFAULT 'rahasia'
        CHECK (gender IN ('pria', 'wanita', 'rahasia')),

    phone_number VARCHAR(20),
    date_of_birth DATE,

    address TEXT,
    district VARCHAR(100),
    city VARCHAR(100),
    province VARCHAR(100),
    postal_code VARCHAR(10),

    role VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('customer', 'operator')),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE loyalty_accounts (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id VARCHAR(35) NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,

    coin_balance INT NOT NULL DEFAULT 100
        CHECK (coin_balance >= 0),

    total_coins_earned INT NOT NULL DEFAULT 100
        CHECK (total_coins_earned >= 0),

    total_coins_spent INT NOT NULL DEFAULT 0
        CHECK (total_coins_spent >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PRODUCT & CATALOG
CREATE TABLE categories (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
    kode VARCHAR(20) PRIMARY KEY DEFAULT (
        'PR-' || LPAD(NEXTVAL('product_code_seq')::TEXT, 6, '0')
    ),

    category_id INT NOT NULL
        REFERENCES categories(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,

    product_type VARCHAR(20) NOT NULL DEFAULT 'beverage'
        CHECK (product_type IN ('beverage', 'food', 'merchandise')),

    price BIGINT NOT NULL CHECK (price >= 0),
    discount_price BIGINT CHECK (discount_price >= 0),

    image_url TEXT,

    stock_quantity INT NOT NULL DEFAULT 0
        CHECK (stock_quantity >= 0),

    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- STORES
CREATE TABLE stores (
    kode VARCHAR(12) PRIMARY KEY DEFAULT (
        'ST-' || LPAD(NEXTVAL('store_code_seq')::TEXT, 9, '0')
    ),
    name TEXT NOT NULL,
    phone_number VARCHAR(20),

    address TEXT,
    district VARCHAR(100),
    city VARCHAR(100),
    province VARCHAR(100),
    postal_code VARCHAR(10),

    opening_time TIME,
    closing_time TIME,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ORDER & CARTS
CREATE TABLE carts (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id VARCHAR(35) NOT NULL
        REFERENCES users(id) ON DELETE CASCADE,
    store_id VARCHAR(12) NOT NULL
        REFERENCES stores(kode) ON DELETE RESTRICT,

    fulfillment_type VARCHAR(20) NOT NULL DEFAULT 'pickup'
        CHECK (fulfillment_type IN ('pickup', 'delivery')),

    status VARCHAR(20) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'checked_out', 'abandoned')),

    special_instruction TEXT,

    expires_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cart_items (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    cart_id INT NOT NULL
        REFERENCES carts(id) ON DELETE CASCADE,

    product_code VARCHAR(20) NOT NULL
        REFERENCES products(kode) ON DELETE RESTRICT,

    quantity INT NOT NULL DEFAULT 1
        CHECK (quantity > 0),

    unit_price BIGINT NOT NULL
        CHECK (unit_price >= 0),

    special_instruction TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cart_item_options (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    cart_item_id INT NOT NULL
        REFERENCES cart_items(id) ON DELETE CASCADE,

    option_name VARCHAR(50) NOT NULL,
    option_value VARCHAR(50) NOT NULL,

    additional_price BIGINT NOT NULL DEFAULT 0
        CHECK (additional_price >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ORDERS
CREATE TABLE orders (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_number VARCHAR(30) NOT NULL UNIQUE,

    user_id VARCHAR(35) NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    store_id VARCHAR(12) NOT NULL
        REFERENCES stores(kode) ON DELETE RESTRICT,

    cart_id INT
        REFERENCES carts(id) ON DELETE SET NULL,

    fulfillment_type VARCHAR(20) NOT NULL
        CHECK (fulfillment_type IN ('pickup', 'delivery')),

    delivery_address TEXT,
    CONSTRAINT check_delivery_address
    CHECK (
        fulfillment_type = 'pickup'
        OR (
            delivery_address IS NOT NULL
            AND LENGTH(TRIM(delivery_address)) > 0
        )
    ),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'confirmed', 'processing',
            'ready', 'completed', 'cancelled'
        )),

    subtotal BIGINT NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    discount_amount BIGINT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    tax_amount BIGINT NOT NULL DEFAULT 0 CHECK (tax_amount >= 0),
    delivery_fee BIGINT NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
    total_amount BIGINT NOT NULL DEFAULT 0 CHECK (total_amount >= 0),

    special_instruction TEXT,

    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

CREATE TABLE order_items (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id INT NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    product_code VARCHAR(20)
        REFERENCES products(kode) ON DELETE SET NULL,

    product_name VARCHAR(100) NOT NULL,

    quantity INT NOT NULL CHECK (quantity > 0),

    unit_price BIGINT NOT NULL CHECK (unit_price >= 0),
    subtotal BIGINT NOT NULL CHECK (subtotal >= 0),

    special_instruction TEXT
);

-- PAYMENTS
CREATE TABLE payments (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id INT NOT NULL
        REFERENCES orders(id) ON DELETE RESTRICT,

    payment_method VARCHAR(30) NOT NULL DEFAULT 'qris'
        CHECK (payment_method IN (
            'qris', 'cash'
        )),

    payment_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (payment_status IN (
            'pending', 'paid', 'failed', 'expired', 'refunded'
        )),

    amount BIGINT NOT NULL CHECK (amount >= 0),

    transaction_id VARCHAR(100) UNIQUE,
    payment_type VARCHAR(50),
    transaction_reference VARCHAR(100),

    paid_at TIMESTAMPTZ,
    expired_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);



-- INDEXES

-- PRODUCTS
CREATE INDEX idx_products_category
    ON products(category_id);

-- STORES
CREATE INDEX idx_stores_city
    ON stores(city);

-- CARTS
CREATE INDEX idx_carts_user_status
    ON carts(user_id, status);
CREATE INDEX idx_carts_store
    ON carts(store_id);

-- CART ITEMS
CREATE INDEX idx_cart_items_cart
    ON cart_items(cart_id);
CREATE INDEX idx_cart_items_product
    ON cart_items(product_code);

-- CART ITEM OPTIONS
CREATE INDEX idx_cart_item_options_item
    ON cart_item_options(cart_item_id);

-- ORDERS
CREATE INDEX idx_orders_user_date
    ON orders(user_id, ordered_at DESC);
CREATE INDEX idx_orders_store_status
    ON orders(store_id, status);
CREATE INDEX idx_orders_cart
    ON orders(cart_id);

-- ORDER ITEMS
CREATE INDEX idx_order_items_order
    ON order_items(order_id);
CREATE INDEX idx_order_items_product
    ON order_items(product_code);

-- PAYMENTS
CREATE INDEX idx_payments_order
    ON payments(order_id);
CREATE INDEX idx_payments_status
    ON payments(payment_status);


CREATE INDEX idx_carts_active_user
    ON carts(user_id)
    WHERE status = 'active';

CREATE INDEX idx_products_available
    ON products(category_id, name)
    WHERE is_active = TRUE
    AND is_available = TRUE;
