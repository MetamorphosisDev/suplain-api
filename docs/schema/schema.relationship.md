-- users - UMKM dan Pemasok
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),

    -- Role pengguna
    role VARCHAR(20) NOT NULL
        CHECK (role IN ('owner', 'supplier')),

    -- Status akun
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMPTZ,

    -- Informasi login
    last_login_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index pengguna
CREATE INDEX idx_users_role ON users(role);

-- Tabel pengguna
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();


-- business - UMKM dan Pemasok
CREATE TABLE business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,

    -- Informasi usaha
    business_name VARCHAR(150) NOT NULL,
    business_description TEXT,
    business_type VARCHAR(100),
    business_category VARCHAR(100),
    established_date DATE,

    -- Informasi kontak
    business_email VARCHAR(255),
    business_phone VARCHAR(20),
    website_url TEXT,

    -- Foto dan identitas usaha
    business_logo_url TEXT,
    business_image_url TEXT,

    -- Alamat usaha
    business_address TEXT NOT NULL,
    village VARCHAR(100),
    district VARCHAR(100),
    city VARCHAR(100) NOT NULL DEFAULT 'Depok',
    province VARCHAR(100) NOT NULL DEFAULT 'Jawa Barat',
    postal_code VARCHAR(10),

    -- Status profil
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index profil usaha
CREATE INDEX idx_business_profiles_district ON business_profiles(district);

-- Tabel profil usaha
CREATE TRIGGER trg_business_profiles_updated_at
BEFORE UPDATE ON business_profiles
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

-- business_information - UMKM dan Pemasok
CREATE TABLE business_information (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    business_id UUID NOT NULL UNIQUE
        REFERENCES business_profiles(id) ON DELETE CASCADE,

    -- Informasi usaha
    business_story TEXT,
    business_field VARCHAR(100),
    main_products TEXT,

    -- Perkembangan usaha
    established_year SMALLINT,
    average_monthly_revenue BIGINT,
    employee_count INTEGER,

    -- Target usaha
    business_goals TEXT,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Validasi data
    CHECK (established_year IS NULL OR established_year >= 1900),
    CHECK (average_monthly_revenue IS NULL OR average_monthly_revenue >= 0),
    CHECK (employee_count IS NULL OR employee_count >= 0)
);

-- Tabel informasi tambahan usaha
CREATE TRIGGER trg_business_information_updated_at
BEFORE UPDATE ON business_information
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();


-- Pemasok
CREATE TABLE categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    supplier_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (supplier_id, name),
    UNIQUE (id, supplier_id)
);

-- Index kategori
CREATE INDEX idx_categories_supplier ON categories(supplier_id);

-- Tabel kategori
CREATE TRIGGER trg_categories_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();


-- Unit - products
CREATE TABLE product_units (
    id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    abbreviation VARCHAR(15) NOT NULL UNIQUE,
    description TEXT
);

INSERT INTO product_units (name, abbreviation, description)
VALUES
    ('Kilogram', 'kg', 'Satuan berat kilogram'),
    ('Gram', 'g', 'Satuan berat gram'),
    ('Liter', 'L', 'Satuan volume liter'),
    ('Mililiter', 'ml', 'Satuan volume mililiter'),
    ('Pieces', 'pcs', 'Satuan jumlah per buah'),
    ('Pack', 'pack', 'Satuan kemasan'),
    ('Dus', 'dus', 'Satuan kemasan dus'),
    ('Botol', 'botol', 'Satuan kemasan botol'),
    ('Sak', 'sak', 'Satuan kemasan karung')
ON CONFLICT DO NOTHING;

CREATE SEQUENCE product_code_seq START 1;

-- Pemasok
CREATE TABLE products (
    code VARCHAR(20) PRIMARY KEY DEFAULT
        ('PR-' || LPAD(NEXTVAL('product_code_seq')::TEXT, 6, '0')),

    supplier_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    category_id BIGINT NOT NULL,
    unit_id SMALLINT NOT NULL
        REFERENCES product_units(id) ON DELETE RESTRICT,

    -- Informasi produk
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price BIGINT NOT NULL CHECK (price >= 0),

    -- Informasi stok
    stock NUMERIC(12,3) NOT NULL DEFAULT 0
        CHECK (stock >= 0),

    minimum_order_quantity NUMERIC(12,3) NOT NULL DEFAULT 1
        CHECK (minimum_order_quantity > 0),

    -- Foto dan status produk
    image_url TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    -- Waktu pencatatan
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (supplier_id, name),
    UNIQUE (code, supplier_id),

    FOREIGN KEY (category_id, supplier_id)
        REFERENCES categories(id, supplier_id)
        ON DELETE RESTRICT
);

-- Index produk
CREATE INDEX idx_products_supplier ON products(supplier_id);

CREATE INDEX idx_products_category ON products(category_id);

CREATE INDEX idx_products_available
    ON products(category_id, name)
    WHERE is_active = TRUE AND is_available = TRUE;

-- Tabel produk
CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE SEQUENCE order_number_seq START 1;

-- order_info - UMKM: mengorder dan Pemasok: menerima
CREATE TABLE orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_number VARCHAR(30) NOT NULL UNIQUE DEFAULT
        ('PO-' || LPAD(NEXTVAL('order_number_seq')::TEXT, 6, '0')),

    -- Pihak yang terlibat dalam pesanan
    buyer_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    supplier_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    -- Status pesanan
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending',
            'confirmed',
            'rejected',
            'completed'
        )),

    -- Informasi harga
    total_price BIGINT NOT NULL DEFAULT 0
        CHECK (total_price >= 0),

    notes TEXT,

    -- Waktu pesanan
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,

    CHECK (buyer_id <> supplier_id),

    UNIQUE (id, supplier_id)
);

-- Index pesanan
CREATE INDEX idx_orders_buyer ON orders(buyer_id, ordered_at DESC);

CREATE INDEX idx_orders_supplier ON orders(supplier_id, ordered_at DESC);

CREATE INDEX idx_orders_status ON orders(supplier_id, status);

-- Tabel pesanan
CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();


-- order item - UMKM: mengorder dan Pemasok: menerima
CREATE TABLE order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id BIGINT NOT NULL
        REFERENCES orders(id) ON DELETE CASCADE,

    product_code VARCHAR(20)
        REFERENCES products(code) ON DELETE SET NULL,

    -- Snapshot informasi produk saat dipesan
    product_name VARCHAR(150) NOT NULL,
    unit_name VARCHAR(50) NOT NULL,
    unit_price BIGINT NOT NULL CHECK (unit_price >= 0),

    -- Jumlah dan subtotal
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    subtotal BIGINT NOT NULL CHECK (subtotal >= 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (subtotal = ROUND(unit_price * quantity)),

    UNIQUE (order_id, product_code)
);

-- Index detail pesanan
CREATE INDEX idx_order_items_order ON order_items(order_id);

CREATE INDEX idx_order_items_product ON order_items(product_code);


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
            'completed'
        )),

    new_status VARCHAR(20) NOT NULL
        CHECK (new_status IN (
            'pending',
            'confirmed',
            'rejected',
            'completed'
        )),

    changed_by UUID
        REFERENCES users(id) ON DELETE SET NULL,

    note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index riwayat status pesanan
CREATE INDEX idx_order_status_history
    ON order_status_histories(order_id, created_at DESC);
