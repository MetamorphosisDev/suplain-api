-- Tambah kolom metode pembayaran ke tabel payments
ALTER TABLE payments
    ADD COLUMN payment_method VARCHAR(50);

-- Index untuk pencarian pembayaran berdasarkan metode
CREATE INDEX idx_payments_payment_method ON payments(payment_method);
