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