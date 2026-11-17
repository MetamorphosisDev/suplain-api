-- Unit - products
CREATE TABLE product_units (
    id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    abbreviation VARCHAR(15) NOT NULL UNIQUE,
    description TEXT
);

INSERT INTO product_units (name, abbreviation, description)
VALUES
    ('Kilogram', 'kg', 'Satuan berat untuk mengukur bahan baku dalam kilogram.'),
    ('Gram', 'g', 'Satuan berat untuk mengukur bahan baku dalam gram.'),
    ('Liter', 'L', 'Satuan volume untuk mengukur cairan dalam liter.'),
    ('Mililiter', 'ml', 'Satuan volume untuk mengukur cairan dalam mililiter.'),
    ('Pieces', 'pcs', 'Satuan jumlah untuk menghitung produk per buah atau unit.'),
    ('Pack', 'pack', 'Satuan kemasan untuk produk yang dijual dalam satu paket.'),
    ('Dus', 'dus', 'Satuan kemasan untuk produk yang dikemas dalam satu kotak.'),
    ('Botol', 'botol', 'Satuan kemasan untuk produk yang disimpan dalam botol.'),
    ('Sak', 'sak', 'Satuan kemasan untuk bahan baku yang dijual dalam karung.')
ON CONFLICT DO NOTHING;