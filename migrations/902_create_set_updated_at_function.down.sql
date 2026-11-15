-- Fungsi shared set_updated_at dihapus terakhir saat rollback penuh,
-- setelah semua tabel yang memuat trigger-nya sudah dirollback.
DROP FUNCTION IF EXISTS set_updated_at();
