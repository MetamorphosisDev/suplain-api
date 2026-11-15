-- Memperbarui updated_at secara otomatis (fungsi shared)
-- Dibuat sebelum tabel-tabel agar trigger di setiap tabel dapat
-- mereferensikan fungsi ini.
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
