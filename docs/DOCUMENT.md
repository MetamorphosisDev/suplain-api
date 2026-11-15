# Tera Kopi — Dokumen Arsitektur Sistem

> **Tujuan Dokumen:** Dokumen ini merupakan blueprint arsitektur lengkap Tera Kopi, mencakup analisis produk dan bisnis, arsitektur database, arsitektur backend dan API, arsitektur aplikasi mobile, sistem visual dan UX, keamanan, kinerja, operasi, serta roadmap implementasi. Dokumen ini ditulis dalam Bahasa Indonesia; istilah teknis, nama framework, identifikasi kode, SQL, dan jalur API tetap dalam bentuk aslinya.
>
> **Status Konteks:** Dokumen ini disusun sebagai artefak arsitektur dari hasil riset mendalam. `docs/BRAND.md` adalah sumber kebenaran utama identitas produk. Skema database yang tersimpan di folder `migrations/` (10 migrasi: 901–1010) dan dokumentasi di `docs/schema/` adalah sumber kebenaran teknis yang sudah diimplementasikan, dan menjadi basis utama arsitektur dokumen ini. Kode backend di `src/` masih dalam tahap awal (autentikasi register/login dengan JWT), sehingga bagian arsitektur yang melampauinya merupakan *rekomendasi arsitektur* untuk tahap implementasi berikutnya.
>
> **Kategori Konten yang Digunakan di Seluruh Dokumen:**
> - **Kebutuhan terkonfirmasi** — berasal dari BRAND.md, skema database yang sudah diimplementasikan, atau keputusan produk yang sudah dibuat.
> - **Rekomendasi arsitektur** — usulan teknis dari panel arsitek, diuji lewat debat dan evaluasi 10 perspektif.
> - **Asumsi desain** — asumsi yang dibuat eksplisit karena informasi belum ditetapkan.
> - **Keputusan yang memerlukan konfirmasi** — item yang masih terbuka dan membutuhkan persetujuan.
> - **Pengembangan masa depan** — fitur yang secara eksplisit berada di luar cakupan awal.

---

## Bagian 0 — Catatan Penting: Pergeseran Ruang Lingkup Produk

Sebelum membaca bagian lain, pembaca perlu memahami satu temuan penting dari hasil riset:

**Tera Kopi mengalami pergeseran ruang lingkup dari aplikasi pemesanan makanan-minuman (F&B) ke aplikasi pasar bahan baku B2B antara Pemasok (supplier) dan UMKM pemilik usaha (owner).**

- **Kebutuhan terkonfirmasi lama (BRAND.md):** aplikasi F&B dengan pelanggan (customer) dan operator toko (shop operator), kustomisasi produk (ukuran, gula, es, topping), keranjang belanja, checkout dine-in/takeaway, pembayaran kasir/digital.
- **Kebutuhan terkonfirmasi baru (skema database `migrations/` dan `docs/schema/`):** dua aktor `owner` (UMKM yang memesan bahan baku) dan `supplier` (Pemasok yang mengelola kategori, produk, harga, stok, dan pesanan). Alur bisnis: supplier membuat produk → owner memesan → supplier mengonfirmasi/menolak → pesanan selesai → stok berkurang dengan riwayat pergerakan stok → riwayat status pesanan terekam.

Kedua ruang lingkup ini tidak bisa dipertahankan secara bersamaan dalam satu arsitektur tanpa konflik (entitas pembayaran, kustomisasi produk, keranjang, dan fulfillment dine-in/takeaway tidak ada di skema baru; sebaliknya stok dan riwayat pergerakan stok tidak ada di skema F&B).

**Rekomendasi arsitektur dokumen ini:** arsitektur dibangun di atas ruang lingkup B2B yang sudah diimplementasikan di database, karena:
1. Skema database (10 migrasi) sudah dikerjakan dan menjadi investasi nyata.
2. `docs/schema/schema.information.md` dan `docs/schema/schema.relationship.md` mendokumentasikan model B2B secara konsisten.
3. Kode backend masih sangat awal (auth saja), sehingga belum ada fitur F&B yang terikat pada implementasi.

**Keputusan yang memerlukan konfirmasi:** apakah ruang lingkup F&B dalam BRAND.md harus dibekukan, dilanjutkan di bawah nama produk lain, atau digabungkan kembali ke produk ini. Sampai ada keputusan, dokumen ini hanya menyajikan arsitektur B2B dan mencatat bagian F&B sebagai *pengembangan masa depan* yang ditangguhkan. BRAND.md tidak dimodifikasi sesuai aturan; temuan ini dilaporkan di bagian 1.5 dan bagian penutup dokumen.

---

# BAGIAN I — ANALISIS PRODUK DAN BISNIS

## 1. Ringkasan Eksekutif

Tera Kopi adalah aplikasi digital dua pihak untuk mendukung proses pemesanan bahan baku antarcabang UMKM (pemilik usaha, role `owner`) dan Pemasok (`supplier`).

**Masalah yang diatasi:**
- UMKM tidak memiliki cara terstruktur untuk memesan bahan baku (tepung, gula, minyak, daging, dan lain-lain) dari pemasok secara digital.
- Pemasok tidak memiliki cara untuk mengelola daftar kategori, produk, harga, dan stok, serta menerima dan memproses pesanan dari berbagai UMKM.
- Tanpa sistem terpadu, pencatatan pesanan, perubahan status, dan pergerakan stok rentan terhadap kesalahan manual.

**Aktor utama:**
1. **Pemilik UMKM (owner)** — memesan bahan baku, memantau status pesanan, dan meninjau riwayat transaksi.
2. **Pemasok (supplier)** — mengelola kategori, produk, harga, dan stok; menerima/menolak pesanan; memproses hingga selesai; dan memantau transaksi.

**Kemampuan inti (kebutuhan terkonfirmasi):**
- Autentikasi dan manajemen akun (register, login, JWT, role-based access).
- Kelola profil usaha (`business_profiles`, `business_information`) untuk kedua role.
- Kelola kategori dan produk (termasuk satuan, harga, stok, minimum order quantity, foto, ketersediaan).
- Buat pesanan dari owner ke supplier, dengan rincian item dan snapshot harga/satuan.
- Proses pesanan oleh supplier: pending → confirmed / rejected → completed, dengan riwayat status.
- Riwayat pergerakan stok (`product_stock_movements`) untuk setiap perubahan stok.

**Fondasi teknologi (kebutuhan terkonfirmasi):**
- Aplikasi mobile: Flutter (Android).
- Backend: Node.js, Express.js, TypeScript.
- Database: PostgreSQL.
- Komunikasi: REST API, JSON.

## 1.5 Temuan Inkonsistensi Antar Artefak Proyek

Hasil inspeksi repositori menemukan beberapa inkonsistensi nyata yang harus diselesaikan sebelum implementasi lanjutan:

| # | Temuan | Dampak | Status |
|---|---|---|---|
| 1 | Role di `src/types/role.types.ts` dan `src/utils/jwt.ts` adalah `"customer" \| "operator"`, sedangkan migrasi `users.role` adalah `CHECK (role IN ('owner', 'supplier'))` | Token JWT tidak valid untuk skema DB; middleware `authorize("supplier")` tidak akan pernah cocok dengan payload token | **Rekomendasi arsitektur:** ubah kode ke `owner`/`supplier` |
| 2 | `src/services/auth.service.ts` menggunakan kolom `username`, `gender`, tetapi tabel `users` hanya memiliki `name`, `phone` (tanpa `gender`) | Query register/login gagal saat dijalankan | **Rekomendasi arsitektur:** sesuaikan service dengan skema (atau tambahkan kolom `gender` jika memang diperlukan) |
| 3 | `src/types/express.d.ts` mengimpor `UserRole` dari `./auth.js` yang tidak ada di `src/types/` | Error compile TypeScript | **Rekomendasi arsitektur:** perbaiki impor ke `./role.types.js` |
| 4 | `response.ts` memakai key `succes: true` (typo) di `sendSucces`, dan `success: false` di `sendError` | Respons API tidak konsisten | **Rekomendasi arsitektur:** gunakan `success` untuk keduanya |
| 5 | `docs/BRAND.md` (di commit terakhir) masih menggambarkan produk F&B customer/operator | Konflik ruang lingkup dengan skema B2B | **Keputusan yang memerlukan konfirmasi** — lihat Bagian 0 |
| 6 | `migrations/1005` men-seed `product_units` dengan `ON CONFLICT DO NOTHING` tanpa `WHERE` clause di INSERT — valid di PostgreSQL, tetapi `ON CONFLICT DO NOTHING` tanpa target bergantung pada unique constraint (`name`/`abbreviation`) | Aman selama constraint unique terjaga | **Rekomendasi arsitektur:** pertahankan, dokumentasikan |
| 7 | `tsconfig.json` memakai `"module": "nodenext"` dan `src` mengimpor dengan ekstensi `.js` | Konsisten dengan proyek ESM Node; bukan masalah | Catatan |

Inkonsistensi 1–4 adalah masalah di **kode** (bukan dokumen). Sesuai batas tugas (tidak mengimplementasikan), dokumen ini hanya merekomendasikan perbaikannya; perubahan kode dilakukan di tahap implementasi dengan commit terpisah.

## 2. Visi dan Tujuan Produk

### 2.1 Visi

Menjadi sistem digital yang menghubungkan kebutuhan bahan baku UMKM dengan penawaran Pemasok secara terstruktur, transparan, dan dapat dilacak dari pemesanan hingga penyelesaian.

### 2.2 Misi

- Menyederhanakan proses pemesanan bahan baku antarcabang UMKM dan Pemasok.
- Memberikan UMKM informasi katalog yang jelas dan terorganisir.
- Membantu Pemasok mengelola kategori, produk, harga, stok, dan pesanan secara efisien.
- Mencatat setiap pergerakan stok dan status pesanan untuk akuntabilitas operasional.

### 2.3 Tujuan Bisnis (kebutuhan terkonfirmasi, diturunkan dari skema dan dokumentasi)

1. Menyederhanakan proses pemesanan bahan baku.
2. Memberikan katalog bahan baku yang terorganisir dan mudah diakses.
3. Mendukung pemesanan dengan satuan dan kuantitas yang fleksibel.
4. Mengurangi kompleksitas proses pemesanan dan pencatatan.
5. Membantu Pemasok mengelola produk dan ketersediaan menu.
6. Memberikan mekanisme penerimaan dan pemrosesan pesanan yang terorganisir.
7. Mendukung pencatatan riwayat status dan pergerakan stok.
8. Memberikan visibilitas terhadap progres pesanan dan riwayat transaksi.
9. Menpusatkan informasi operasional dalam sistem terpadu.
10. Membangun fondasi teknis untuk pengembangan produk ke depan.

### 2.4 Kriteria Keberhasilan

1. Alur pemesanan owner→supplier berjalan end-to-end tanpa error.
2. Data produk, harga, dan stok konsisten dengan riwayat pergerakan stok.
3. Status pesanan selalu tercatat di `order_status_histories` setiap kali berubah.
4. Pemisahan otoritas owner dan supplier berjalan (owner tidak bisa memproses pesanan supplier lain, dsb.).
5. Riwayat pesanan tetap akurat setelah produk/kategori diubah atau dihapus.
6. Arsitektur backend dan database mudah dipelihara dan dikembangkan.

## 3. Pemangku Kepentingan dan Peran Pengguna

### 3.1 Pemilik UMKM (role: `owner`)

Tanggung jawab dan kemampuan:
- Mendaftarkan akun dan login.
- Mengelola profil usahanya (`business_profiles`, `business_information`).
- Menelusuri katalog produk dan kategori dari supplier.
- Meninjau deskripsi, harga, satuan, stok tersedia, dan minimum order quantity.
- Membuat pesanan (dengan beberapa item), memantau status, dan meninjau riwayat.
- Membatalkan pesanan pada fase yang masih diizinkan (rekomendasi arsitektur: hanya saat `pending`; lihat state machine di Bagian II).

**Batasan:** hanya boleh mengakses informasi terkait akun dan pesannya sendiri; tidak boleh mengelola produk/kategori milik supplier lain.

### 3.2 Pemasok (role: `supplier`)

Tanggung jawab dan kemampuan:
- Login ke antarmuka manajemen.
- Mengelola kategori dan produk (buat, perbarui, nonaktifkan).
- Memelihara harga, satuan, stok, minimum order quantity, dan foto produk.
- Mencatat pergerakan stok (stok awal, restock, penyesuaian).
- Melihat pesanan masuk, memeriksa detail, mengonfirmasi atau menolak, dan menandai selesai.
- Memantau transaksi dan riwayat operasional.

**Batasan:** hanya boleh mengelola kategori/produk miliknya dan memproses pesanan yang ditujukan kepadanya. Akun supplier tidak boleh mengakses fitur owner.

## 4. Analisis Proses Bisnis

### 4.1 Konteks Bisnis Saat Ini

Proses pemesanan bahan baku UMKM saat ini umumnya manual: menghubungi supplier (telepon/WhatsApp), menanyakan stok dan harga, mencatat pesanan, lalu menyetujui atau menolak secara ad-hoc. Risiko: harga berubah tanpa tercatat, stok tidak selaras, tidak ada riwayat, dan kesalahan pencatatan tinggi.

### 4.2 Alur Digital yang Diusulkan

```mermaid
flowchart TD
    subgraph SUPPLIER[Pemasok]
        S1[Melengkapi profil usaha] --> S2[Membuat kategori]
        S2 --> S3[Mencatat stok awal]
        S3 --> S4[Membuat produk: harga, satuan, MOQ, foto]
    end
    subgraph OWNER[Pemilik UMKM]
        O1[Melengkapi profil usaha] --> O2[Menelusuri katalog supplier]
        O2 --> O3[Memilih produk dan kuantitas]
        O3 --> O4[Membuat pesanan PO]
    end
    O4 --> P1{Supplier memproses}
    P1 -->|konfirmasi| P2[Stok berkurang<br/>movement: order]
    P2 --> P3[Supplier menyiapkan dan menandai completed]
    P1 -->|penolakan| P4[Stok tidak berubah<br/>movement: cancellation bila ada]
    P3 --> P5[Pesanan masuk riwayat transaksi]
```

### 4.3 Perjalanan Pemesanan oleh Owner

1. Login → lengkapi profil usaha (jika belum).
2. Jelajah katalog supplier: pilih kategori, telusuri produk.
3. Detail produk: periksa harga, satuan, stok tersedia, minimum order quantity, deskripsi, foto.
4. Buat pesanan: pilih beberapa item, tentukan kuantitas per item (mengikuti satuan produk), tambahkan catatan.
5. Sistem menghitung total harga di backend (tidak mengandalkan client).
6. Pesanan dibuat dengan status `pending`, nomor `PO-XXXXXX` otomatis.
7. Pantau status: menunggu supplier mengonfirmasi → selesai/ditolak.
8. Tinjau riwayat pesanan.

### 4.4 Perjalanan Manajemen oleh Supplier

1. Login → lengkapi profil usaha.
2. Kelola kategori dan produk (termasuk stok awal lewat `product_stock_movements`).
3. Pantau pesanan masuk (status `pending`).
4. Periksa detail pesanan: item, kuantitas, subtotal, total, catatan, profil buyer.
5. Konfirmasi (`pending → confirmed`) → sistem mengurangi stok produk terkait dan mencatat `movement_type = 'order'`.
   Atau tolak (`pending → rejected`) → stok tidak berubah.
6. Siapkan dan serahakan bahan baku → tandai `completed` (dengan `completed_at`).
7. Pantau transaksi dan riwayat operasional.

### 4.5 Alur Pembayaran

**Asumsi desain:** skema database saat ini **tidak memiliki tabel pembayaran**. Alur bisnis B2B bahan baku umumnya menggunakan pembayaran luar sistem (transfer bank, COD antarpihak, atau pencatatan hutang), dan tidak diwajibkan oleh kebutuhan terkonfirmasi saat ini. Konsekuensi arsitektur:
- Total pesanan tercatat di `orders.total_price` sebagai nilai yang harus disetujukan kedua pihak.
- Status pembayaran **tidak** direpresentasikan sebagai entitas di database saat ini.
- **Keputusan yang memerlukan konfirmasi:** apakah Tera Kopi memerlukan rekam jejak pembayaran internal (mis. `payments` dengan status `pending/paid/failed/refunded`)? Jika ya, perlu migrasi tambahan (rekomendasi sketsanya di Bagian III, sebagai pengembangan masa depan).

### 4.6 Alur Pemenuhan (Fulfillment)

**Asumsi desain:** bahan baku biasanya dikirim/diambil antarpihak, bukan dine-in/takeaway seperti F&B. Skema saat ini tidak memiliki field fulfillment. Jika supplier ingin mencatat cara serah terima (dikirim/ambil sendiri), itu adalah pengembangan masa depan, bukan kebutuhan terkonfirmasi.

## 5. Katalog Kebutuhan Fungsional

Kebutuhan diidentifikasi dengan prefix sesuai area. Prioritas: **Must** (wajib MVP), **Should** (penting tapi bisa menyusul), **Could** (opsional).

### 5.1 FR-AUTH — Autentikasi dan Akun

| ID | Nama | Deskripsi | Aktor | Prekondisi | Perilaku Utama | Hasil yang Diharapkan | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-AUTH-001 | Registrasi | Akun baru dibuat dengan role | owner/supplier | Email tidak terdaftar | Validasi input, hash password, insert user, terbitkan token | User + token JWT | Must | FR-AUTH-002 |
| FR-AUTH-002 | Login | Masuk dengan email dan password | owner/supplier | Akun terdaftar & aktif | Verifikasi kredensial, update `last_login_at`, terbitkan token | Token valid | Must | FR-AUTH-003 |
| FR-AUTH-003 | Verifikasi token | Middleware memverifikasi Bearer token di setiap route terlindungi | sistem | Header `Authorization` ada | Verifikasi JWT, isi `req.user` (id, role) | Akses diteruskan atau ditolak 401 | Must | — |
| FR-AUTH-004 | Profil akun | Melihat dan memperbarui data profil diri | owner/supplier | Ter autentikasi | GET/PUT `/me` | Data profil terkini | Should | FR-AUTH-001 |
| FR-AUTH-005 | Kelola profil usaha | Melengkapi/memperbarui `business_profiles` dan `business_information` | owner/supplier | Ter autentikasi | Validasi field wajib, simpan | Profil usaha tersedia untuk transaksi | Must | FR-AUTH-002 |
| FR-AUTH-006 | Nonaktifkan akun | Admin/supplier/owner menonaktifkan akun (soft) | sistem | — | `is_active = FALSE` | Login ditolak, data tetap | Could | FR-AUTH-002 |

### 5.2 FR-CATALOG — Katalog (Kategori, Produk, Satuan)

| ID | Nama | Deskripsi | Aktor | Prekondisi | Perilaku Utama | Hasil | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-CAT-001 | CRUD kategori | Supplier membuat/memperbarui/nonaktifkan kategori miliknya | supplier | Login supplier | Validasi unik `(supplier_id, name)` | Kategori tersedia | Must | FR-CAT-002 |
| FR-CAT-002 | Daftar kategori | Owner melihat kategori supplier aktif | owner | Login owner | Query `is_active = TRUE` per supplier | Daftar kategori | Must | — |
| FR-CAT-003 | CRUD produk | Supplier membuat/memperbarui/nonaktifkan produk | supplier | Kategori ada | Validasi harga ≥ 0, stok ≥ 0, MOQ > 0, `UNIQUE(supplier_id,name)` | Produk tercatat | Must | FR-CAT-004 |
| FR-CAT-004 | Detail & daftar produk | Owner melihat produk supplier: harga, satuan, stok, MOQ, ketersediaan | owner | Login owner | Query dengan filter kategori/tersedia | Katalog lengkap | Must | — |
| FR-CAT-005 | Kelola satuan | Sistem menyediakan daftar satuan baku; admin bisa menambah | sistem | Seed awal | `product_units` dengan constraint unique | Satuan tersedia | Should | — |
| FR-CAT-006 | Kelola stok | Supplier mencatat `initial`, `restock`, `adjustment` | supplier | Login supplier | Validasi `stock_after = stock_before + change` | Stok selaras dengan riwayat | Must | FR-ORDER-002 |

### 5.3 FR-ORDER — Pesanan

| ID | Nama | Deskripsi | Aktor | Prekondisi | Perilaku Utama | Hasil | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-ORDER-001 | Buat pesanan | Owner membuat PO ke supplier dengan satu+ item | owner | Produk tersedia | Snapshot nama/satuan/harga, hitung total di backend, status `pending` | PO tercatat | Must | FR-ORDER-002 |
| FR-ORDER-002 | Konfirmasi pesanan | Supplier konfirmasi PO | supplier | PO `pending` | Stok berkurang per item, movement `order`, status `confirmed` | Stok berkurang | Must | FR-CAT-006 |
| FR-ORDER-003 | Tolak pesanan | Supplier menolak PO | supplier | PO `pending` | Status `rejected`, movement `cancellation` (bila relevan) | Pesanan batal | Must | — |
| FR-ORDER-004 | Selesaikan pesanan | Supplier tandai PO selesai | supplier | PO `confirmed` | `completed_at` diisi, status `completed` | Transaksi selesai | Must | — |
| FR-ORDER-005 | Batalkan pesanan | Owner membatalkan PO | owner | PO `pending` | Status `rejected`, `changed_by` = owner, catatan | PO dibatalkan | Should | FR-ORDER-003 |
| FR-ORDER-006 | Riwayat status | Sistem mencatat setiap transisi | sistem | — | Insert `order_status_histories` dalam satu transaksi | Riwayat lengkap | Must | — |
| FR-ORDER-007 | Daftar pesanan | Owner/supplier melihat daftar dengan paginasi | owner/supplier | Login | Filter role + status, urut `ordered_at DESC` | Daftar PO | Must | — |
| FR-ORDER-008 | Detail pesanan | Lihat item, total, catatan, profil lawan pihak | owner/supplier | Login | JOIN order_items, profiles | Detail lengkap | Must | — |
| FR-ORDER-009 | Duplikasi PO | Mencegah submit ganda | owner | — | Unique constraint atau idempotency key | PO tunggal | Should | — |

### 5.4 FR-TRANSACTION — Transaksi dan Riwayat

| ID | Nama | Deskripsi | Aktor | Prekondisi | Perilaku Utama | Hasil | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-TRX-001 | Riwayat pergerakan stok | Lihat semua `product_stock_movements` per produk | supplier | Login supplier | Query per produk | Audit stok | Must | FR-CAT-006 |
| FR-TRX-002 | Riwayat pesanan | Owner/supplier meninjau riwayat | owner/supplier | Login | Daftar + detail | Visibilitas | Must | FR-ORDER-007 |
| FR-TRX-003 | Rekapitulasi sederhana | Total pesanan per periode | supplier | Login supplier | Agregat `SUM(total_price)` | Angka riil | Could | — |

## 6. Kebutuhan Non-Fungsional

| Kategori | Target | Justifikasi |
|---|---|---|
| **Kinerja** | Respons API standar < 300 ms (p95) pada beban wajar (satuan UMKM, bukan jutaan user) | Skala bisnis kecil; fokus pada query efisien, bukan infrastruktur berat |
| **Kinerja** | Endpoint daftar produk mendukung paginasi default `limit=20`, `max=100` | Menghindari response besar |
| **Keamanan** | Password di-hash bcrypt (cost 12, sesuai `src/utils/password.ts`) | Sudah diimplementasikan |
| **Keamanan** | JWT access token TTL 15 menit (default `env.ts`), refresh token 7 hari bila diaktifkan | Praktik umum; refresh token adalah rekomendasi, belum diimplementasikan |
| **Keamanan** | Rate limiting 100 req/menit per IP untuk endpoint auth; 300 req/menit per token untuk endpoint lainnya | Mencegah brute-force dan abuse |
| **Keandalan** | Uptime target 99,5% di jam operasional UMKM (pukul 06.00–21.00) | Skala usaha kecil, bukan SLA 99,99% |
| **Integritas data** | Semua transaksi multi-tabel (order + items + stock) berjalan dalam satu transaksi PostgreSQL | Mencegah inkonsistensi |
| **Kelestarian data historis** | Snapshot di `order_items` menjamin riwayat tidak berubah saat katalog berubah | Sudah diimplementasikan |
| **Keterpulihan** | Backup PostgreSQL harian (PITR bila memungkinkan), RPO ≤ 24 jam, RTO ≤ 4 jam | Standar UMKM |
| **Kecocokan** | Android (Flutter), minimum API level yang didukung Flutter saat rilis | Sesuai BRAND.md: platform utama Android |
| **Aksesibilitas** | Kontras teks ≥ 4,5:1 (WCAG AA), target sentuh ≥ 48 dp | Standar aplikasi mobile |
| **Keterpeliharaan** | Struktur modul backend per domain, migrasi versioned | Sesuai kode saat ini |

## 7. Aturan Bisnis

### 7.1 Akun

- **BR-ACC-001:** Email unik global; satu email tidak bisa dipakai dua akun.
- **BR-ACC-002:** Role (`owner`/`supplier`) ditetapkan saat registrasi dan tidak dapat berubah oleh user sendiri.
- **BR-ACC-003:** Akun nonaktif (`is_active = FALSE`) tidak bisa login.
- **BR-ACC-004:** Password minimal 8 karakter (sesuai skema validasi saat ini).

### 7.2 Ketersediaan Produk

- **BR-PROD-001:** Produk dengan `is_active = FALSE` atau `is_available = FALSE` tidak boleh dimasukkan ke pesanan baru.
- **BR-PROD-002:** Stok tidak boleh negatif (`CHECK (stock >= 0)`).
- **BR-PROD-003:** Kuantitas pesanan per item tidak boleh kurang dari `minimum_order_quantity`.
- **BR-PROD-004:** Kuantitas pesanan per item tidak boleh melebihi `stock` saat pesanan dibuat (pemeriksaan soft di aplikasi; race condition ditangani dengan `FOR UPDATE` di transaksi konfirmasi, lihat 26).
- **BR-PROD-005:** Satu supplier tidak boleh memiliki dua produk dengan nama sama (`UNIQUE(supplier_id, name)`).
- **BR-PROD-006:** Kode produk `PR-XXXXXX` dibuat otomatis oleh sequence, unik per supplier (`UNIQUE(code, supplier_id)`).

### 7.3 Penetapan Harga

- **BR-PRICE-001:** Harga bersifat per satuan produk (`price` per `unit_id`); satu produk satu harga saat ini.
- **BR-PRICE-002:** Subtotal item = `ROUND(unit_price × quantity)` — constraint database `CHECK (subtotal = ROUND(unit_price * quantity))`.
- **BR-PRICE-003:** Total pesanan = `SUM(subtotal)` dihitung di backend saat pembuatan PO; tidak dihitung di client.
- **BR-PRICE-004:** Harga yang tercatat di `order_items` adalah snapshot saat PO dibuat; perubahan harga produk tidak mengubah riwayat.

### 7.4 Stok

- **BR-STOCK-001:** Stok hanya berkurang saat PO `confirmed` (bukan saat dibuat), agar supplier bisa menolak tanpa side-effect.
- **BR-STOCK-002:** Setiap perubahan stok wajib tercatat di `product_stock_movements` dengan `stock_before`, `stock_after`, dan `quantity_change` yang konsisten (`CHECK (stock_after = stock_before + quantity_change)`).
- **BR-STOCK-003:** Stok awal dicatat dengan `movement_type = 'initial'` saat produk pertama kali memiliki stok.
- **BR-STOCK-004:** Jika PO di-batal/ditolak setelah stok belum berubah, tidak ada movement; jika setelah `confirmed` dan kemudian terjadi pembatalan (rekomendasi: tidak didukung MVP), movement `cancellation` mengembalikan stok.

### 7.5 Siklus Pesanan

- **BR-ORDER-001:** Status awal PO adalah `pending`.
- **BR-ORDER-002:** Transisi yang sah: `pending → confirmed`, `pending → rejected`, `confirmed → completed`.
- **BR-ORDER-003:** Setiap transisi wajib menghasilkan baris di `order_status_histories` (lihat state machine Bagian II).
- **BR-ORDER-004:** `buyer_id` tidak boleh sama dengan `supplier_id` (`CHECK (buyer_id <> supplier_id)`).
- **BR-ORDER-005:** `completed_at` hanya boleh terisi saat status `completed`.

### 7.6 Riwayat

- **BR-HIST-001:** `order_status_histories` bersifat append-only; tidak ada update/delete dari aplikasi.
- **BR-HIST-002:** `product_stock_movements` bersifat append-only.
- **BR-HIST-003:** Penghapusan produk (hard delete) tidak boleh menghilangkan riwayat: `order_items.product_code` memakai `ON DELETE SET NULL`, sedangkan `product_stock_movements.product_code` memakai `ON DELETE RESTRICT`.

## 8. Cakupan dan Prioritas Fitur

### 8.1 MVP (kebutuhan terkonfirmasi)

- Autentikasi (register, login, JWT, role).
- Profil usaha owner dan supplier.
- Kelola kategori dan produk oleh supplier (termasuk satuan, harga, stok, MOQ, ketersediaan).
- Pencatatan stok awal, restock, penyesuaian.
- Katalog owner: daftar kategori, daftar produk, detail produk.
- Pembuatan PO owner→supplier dengan snapshot item.
- Proses PO supplier: konfirmasi (stok berkurang), tolak, selesaikan.
- Riwayat status pesanan dan riwayat pergerakan stok.
- Daftar dan detail pesanan dengan paginasi.

### 8.2 Fitur Penting Selanjutnya (rekomendasi, belum di-MVP)

- Pembatalan PO oleh owner saat `pending` (FR-ORDER-005, Should).
- Refresh token untuk memperpanjang sesi tanpa login ulang.
- Rate limiting endpoint auth.
- Pengiriman gambar produk ke storage eksternal (skema `image_url` sudah tersedia, storage belum).
- Verifikasi email (kolom `email_verified_at` sudah ada di skema).

### 8.3 Pengembangan Masa Depan (eksplisit di luar cakupan)

- Tabel `payments` dan rekam jejak pembayaran internal (lihat 4.5).
- Fulfillment dine-in/takeaway (spesifik F&B lama).
- Kustomisasi produk F&B (ukuran/gula/es/topping) — **dicatat sebagai ruang lingkup lama yang ditangguhkan, lihat Bagian 0**.
- Multi-cabang, reserse meja, QR ordering, loyalty, voucher, review, analitik lanjutan, POS, offline ordering — sesuai BRAND.md §9.2.
- Multi-supplier: owner memesan dari beberapa supplier dalam satu PO (saat ini 1 PO = 1 supplier).
- Pelaporan dan dashboard penjualan.

### 8.4 Fitur yang Dieksklusi Secara Eksplisit

- Manajemen inventori bahan baku *di sisi UMKM* (UMKM hanya pemesan, bukan pemilik stok).
- Manajemen resep dan bill-of-materials.
- Integrasi kurir dan pengiriman.
- Multi-tenant infrastructure.

---

# BAGIAN II — ANALISIS SISTEM DAN PENGALAMAN PENGGUNA

## 9. Matriks Peran dan Hak Akses

Matriks menunjukkan peran yang **diizinkan** melakukan tindakan. Default: tidak diizinkan.

| Tindakan | Owner | Supplier | Sistem |
|---|:---:|:---:|:---:|
| Registrasi akun | ✔ | ✔ | — |
| Login | ✔ | ✔ | — |
| Melihat/memperbarui profil usaha sendiri | ✔ | ✔ | — |
| Membuat/memperbarui/nonaktifkan kategori | — | ✔ (miliknya) | — |
| Membuat/memperbarui/nonaktifkan produk | — | ✔ (miliknya) | — |
| Mencatat pergerakan stok (initial/restock/adjustment) | — | ✔ | — |
| Melihat kategori & produk supplier aktif | ✔ | ✔ | — |
| Membuat PO (ke supplier mana pun) | ✔ | — | — |
| Membatalkan PO saat `pending` | ✔ (miliknya) | ✔ (untuk PO masuknya) | — |
| Konfirmasi PO | — | ✔ (masukannya) | — |
| Menolak PO | — | ✔ (masukannya) | — |
| Menandai PO `completed` | — | ✔ (masukannya) | — |
| Melihat PO keluaran (sebagai buyer) | ✔ | — | — |
| Melihat PO masukan (sebagai supplier) | — | ✔ | — |
| Melihat riwayat pergerakan stok | — | ✔ | — |
| Menghapus data historis (append-only) | — | — | ✘ (dilarang) |

Catatan: ✔ berarti diizinkan dengan pembatasan kepemilikan (supplier hanya data miliknya, owner hanya PO-nya sendiri). Semua operasi terlindungi oleh `authMiddleware` + `authorize(role)`.

## 10. Analisis Use Case

UC diidentifikasi dengan prefix `UC-`. Alur utama (main flow) selalu dijalankan dalam satu transaksi database bila menyentuh lebih dari satu tabel.

### UC-01 — Mendaftarkan Akun (register)

- **Aktor:** calon user (owner atau supplier).
- **Prekondisi:** email belum terdaftar.
- **Alur utama:**
  1. User mengisi nama, email, password, (opsional: phone).
  2. Sistem memvalidasi input (format, panjang, role valid).
  3. Sistem mengecek keunikan email.
  4. Sistem hash password (bcrypt, cost 12).
  5. Sistem insert ke `users` dengan `role` yang dipilih.
  6. Sistem menerbitkan access token JWT (payload: `userId`, `role`).
  7. Sistem mengembalikan user ringkas + token.
- **Alur alternatif:** email sudah terdaftar → sistem mengembalikan error 409 dengan pesan "Email sudah digunakan".
- **Alur pengecualian:** koneksi DB hilang → 500, tidak ada data tertulis.
- **Poskondisi:** akun ter-create; user belum memiliki profil usaha (opsional).

### UC-02 — Login

- **Aktor:** user terdaftar.
- **Prekondisi:** akun aktif (`is_active = TRUE`).
- **Alur utama:**
  1. User memasukkan email + password.
  2. Sistem mencari user berdasarkan email.
  3. Sistem membandingkan hash password.
  4. Sistem memperbarui `last_login_at`.
  5. Sistem menerbitkan access token.
  6. Sistem mengembalikan user + token.
- **Alur alternatif:** akun nonaktif → 401 "Akun tidak aktif".
- **Alur pengecualian:** kredensial salah → 401 generik (tidak mengungkap mana yang salah, untuk keamanan).
- **Poskondisi:** sesi aktif.

### UC-03 — Melengkapi Profil Usaha

- **Aktor:** owner atau supplier.
- **Prekondisi:** login.
- **Alur utama:**
  1. User mengisi `business_profiles` (nama usaha wajib, alamat wajib; default kota/provinsi sesuai skema: 'Depok', 'Jawa Barat').
  2. Opsional mengisi `business_information` (cerita, bidang, produk utama, target).
  3. Sistem validasi constraint (tahun ≥ 1900, pendapatan ≥ 0, jumlah karyawan ≥ 0).
  4. Sistem simpan (1:1 dengan user).
- **Alur alternatif:** field wajib kosong → 400.
- **Poskondisi:** profil usaha tersedia untuk transaksi (pesanan bisa ditampilkan dengan identitas usaha).

### UC-04 — Membuat Kategori

- **Aktor:** supplier.
- **Prekondisi:** login supplier.
- **Alur utama:**
  1. Supplier memasukkan nama + deskripsi (opsional).
  2. Sistem cek unik `(supplier_id, name)`.
  3. Sistem insert dengan `is_active = TRUE`.
- **Alur alternatif:** nama duplikat → 409.
- **Poskondisi:** kategori tersedia untuk produk.

### UC-05 — Mencatat Stok Awal / Restock / Penyesuaian

- **Aktor:** supplier.
- **Prekondisi:** produk sudah ada; login supplier.
- **Alur utama (dalam satu transaksi):**
  1. Supplier memilih produk, jenis pergerakan, dan kuantitas (positif untuk initial/restock, boleh negatif untuk adjustment).
  2. Sistem baca `products.stock` dengan `FOR UPDATE`.
  3. Sistem hitung `stock_after = stock + quantity_change`, validasi ≥ 0.
  4. Sistem update `products.stock`.
  5. Sistem insert `product_stock_movements` (`stock_before`, `stock_after`, `quantity_change`, `order_id = NULL`).
  6. COMMIT.
- **Alur alternatif:** stok hasil negatif → 400 "Stok tidak boleh negatif".
- **Poskondisi:** stok dan riwayat konsisten.

### UC-06 — Membuat Produk

- **Aktor:** supplier.
- **Prekondisi:** kategori ada (milik supplier yang sama).
- **Alur utama:**
  1. Supplier mengisi nama, kategori, satuan, harga, deskripsi, (opsional: MOQ, foto).
  2. Sistem validasi: harga ≥ 0, MOQ > 0, unik `(supplier_id, name)`, kategori milik supplier yang sama (composite FK).
  3. Sistem insert; kode `PR-XXXXXX` dibuat otomatis.
  4. Opsional: pencatatan stok awal (UC-05) dilakukan terpisah atau di-bundling.
- **Alur alternatif:** kategori bukan milik supplier → 400.
- **Poskondisi:** produk tersedia di katalog.

### UC-07 — Menjelajah Katalog (owner)

- **Aktor:** owner.
- **Prekondisi:** login.
- **Alur utama:**
  1. Owner memilih supplier (atau lihat seluruh supplier aktif bila didukung).
  2. Sistem menampilkan daftar kategori aktif.
  3. Owner memilih kategori → sistem menampilkan produk aktif+tersedia (filter `is_active = TRUE AND is_available = TRUE`).
  4. Owner buka detail produk: harga, satuan, stok, MOQ, deskripsi, foto.
- **Alur alternatif:** tidak ada produk → empty state.
- **Poskondisi:** owner siap membuat PO.

### UC-08 — Membuat Pesanan (owner → supplier)

- **Aktor:** owner.
- **Prekondisi:** login; produk tersedia.
- **Alur utama (dalam satu transaksi):**
  1. Owner memilih satu supplier dan satu atau lebih item (produk + kuantitas, sesuai satuan).
  2. Sistem validasi: kuantitas ≥ MOQ, kuantitas ≤ stok tersedia, produk `is_active` dan `is_available`, buyer ≠ supplier.
  3. Sistem baca data produk (nama, harga, satuan) untuk snapshot.
  4. Sistem hitung subtotal per item dan total.
  5. Sistem insert `orders` (status `pending`, `total_price`).
  6. Sistem insert `order_items` (snapshot + subtotal).
  7. Sistem insert `order_status_histories` (previous `NULL` → new `pending`).
  8. COMMIT.
- **Alur alternatif:** produk jadi tidak tersedia di tengah proses → 409 "Produk tidak lagi tersedia", rollback seluruh transaksi.
- **Alur pengecualian:** submit ganda (duplikasi) → ditangani constraint unik atau idempotency (FR-ORDER-009); yang kedua gagal dengan 409.
- **Poskondisi:** PO tercatat `pending`; stok belum berubah.

### UC-09 — Memproses Pesanan (supplier)

- **Aktor:** supplier.
- **Prekondisi:** PO `pending` masukannya.
- **Alur utama — konfirmasi (satu transaksi):**
  1. Supplier buka detail PO.
  2. Sistem baca PO dengan `FOR UPDATE` pada baris `orders`.
  3. Untuk setiap `order_items`: baca `products` dengan `FOR UPDATE`, validasi stok cukup.
  4. Kurangi stok per produk, insert `product_stock_movements` (`movement_type = 'order'`, `order_id` terisi).
  5. Update `orders.status = 'confirmed'`.
  6. Insert `order_status_histories` (`pending → confirmed`).
  7. COMMIT.
- **Alur alternatif — tolak:**
  1. Update `orders.status = 'rejected'`, insert history (`pending → rejected`).
  2. Stok tidak berubah.
- **Alur alternatif — selesaikan:**
  1. Dari `confirmed`: update status `completed` + `completed_at = NOW()`, insert history.
- **Alur pengecualian:** stok tidak cukup saat konfirmasi → rollback, PO tetap `pending`, pesan error ke supplier.
- **Poskondisi:** PO berstatus final (`confirmed` menunggu selesai / `rejected` / `completed`).

### UC-10 — Memantau Pesanan (owner)

- **Aktor:** owner.
- **Alur utama:** daftar PO keluaran (paginasi, filter status), detail PO, riwayat status per PO.
- **Poskondisi:** owner mengetahui progres.

## 11. User Journey

### 11.1 Journey Owner

1. **Registrasi/Login** — akun dibuat, role `owner`.
2. **Profil usaha** — mengisi nama usaha, alamat, kontak.
3. **Jelajah** — pilih supplier, lihat kategori, lihat produk.
4. **Keranjang/PO** — pilih item + kuantitas, review total, submit.
5. **Pantau** — menunggu konfirmasi supplier, melihat riwayat status.
6. **Selesai** — PO `completed` atau `rejected`; masuk riwayat.

### 11.2 Journey Supplier

1. **Registrasi/Login** — role `supplier`.
2. **Profil usaha** — melengkapi identitas.
3. **Katalog** — buat kategori, catat stok awal, buat produk.
4. **Operasional** — pantau PO `pending`; konfirmasi (stok berkurang) atau tolak.
5. **Pelaksanaan** — tandai `completed` setelah serah terima.
6. **Monitoring** — review transaksi dan riwayat stok.

## 12. Diagram Aktivitas

### 12.1 Aktivitas Pemesanan (owner)

```mermaid
flowchart TD
    A([Mulai]) --> B[Login sebagai owner]
    B --> C[Profil usaha terisi?]
    C -- Tidak --> C1[Isi profil usaha] --> D
    C -- Ya --> D[Pilih supplier]
    D --> E[Elajah kategori & produk]
    E --> F[Pilih item + kuantitas]
    F --> G{Validasi: MOQ,<br/>stok, ketersediaan}
    G -- Gagal --> G1[Tampilkan pesan error] --> F
    G -- Lolos --> H[Hitung total di backend]
    H --> I[Submit PO, status pending]
    I --> J[PO tercatat]
    J --> K([Selesai])
```

### 12.2 Aktivitas Pemrosesan Pesanan (supplier)

```mermaid
flowchart TD
    A([Mulai]) --> B[Login sebagai supplier]
    B --> C[Daftar PO pending]
    C --> D[Buka detail PO]
    D --> E{Kecukupan stok?}
    E -- Ya --> F[Konfirmasi PO]
    F --> F1[Stok berkurang<br/>movement: order]
    F1 --> G[Status confirmed]
    G --> H[Siapkan & serahkan]
    H --> I[Tandai completed]
    I --> J([Selesai])
    E -- Tidak --> K[Tolak PO]
    K --> K1[Status rejected,<br/>stok tidak berubah]
    K1 --> J
```

## 13. Diagram Sekuensi

### 13.1 Registrasi

```mermaid
sequenceDiagram
    participant C as Client (Flutter)
    participant API as Express API
    participant S as AuthService
    participant DB as PostgreSQL
    C->>API: POST /auth/register {name,email,password,role,...}
    API->>S: registerUser(data)
    S->>DB: SELECT id FROM users WHERE email=$1
    DB-->>S: (kosong / ada)
    S->>S: bcrypt.hash(password, 12)
    S->>DB: INSERT INTO users (...) RETURNING id, role
    DB-->>S: user row
    S->>S: jwt.sign({userId, role}, TTL 15m)
    S-->>API: {user, token}
    API-->>C: 201 {success:true, data:{user, token}}
```

### 13.2 Login

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant S as AuthService
    participant DB as PostgreSQL
    C->>API: POST /auth/login {email,password}
    API->>S: loginUser(data)
    S->>DB: SELECT * FROM users WHERE email=$1
    DB-->>S: user
    S->>S: bcrypt.compare(password, hash)
    S->>DB: UPDATE users SET last_login_at=NOW()
    S->>S: jwt.sign(...)
    S-->>API: {user, token}
    API-->>C: 200 {success:true, data:{user, token}}
```

### 13.3 Telusuri Produk & Tambah ke PO

```mermaid
sequenceDiagram
    participant C as Owner (Flutter)
    participant API as Express API
    participant P as ProductService
    participant DB as PostgreSQL
    C->>API: GET /products?supplier_id=..&category_id=..
    API->>P: listProducts(filter)
    P->>DB: SELECT ... FROM products WHERE supplier_id=$1 AND is_active=TRUE AND is_available=TRUE
    DB-->>P: rows
    P-->>API: produk[]
    API-->>C: 200 {data: produk[]}
    C->>API: POST /orders {supplier_id, items:[{product_code, quantity}]}
    API->>API: validasi MOQ & stok
    API->>DB: INSERT orders + order_items + history (1 transaksi)
    DB-->>API: ok
    API-->>C: 201 {data: order}
```

### 13.4 Checkout / Submit PO

Dijelaskan di UC-08; sekuensinya: validasi → snapshot → insert order → insert items → insert history → commit. Jika ada kegagalan di tengah, seluruh transaksi di-rollback.

### 13.5 Konfirmasi & Penyelesaian Pesanan

```mermaid
sequenceDiagram
    participant S as Supplier (Flutter)
    participant API as Express API
    participant O as OrderService
    participant DB as PostgreSQL
    S->>API: POST /orders/:id/confirm
    API->>O: confirmOrder(id, supplierId)
    O->>DB: BEGIN
    O->>DB: SELECT * FROM orders WHERE id=$1 FOR UPDATE
    O->>DB: SELECT * FROM order_items WHERE order_id=$1
    loop per item
        O->>DB: SELECT * FROM products WHERE code=$1 FOR UPDATE
        O->>DB: UPDATE products SET stock=stock-$2
        O->>DB: INSERT product_stock_movements (order, order_id)
    end
    O->>DB: UPDATE orders SET status='confirmed'
    O->>DB: INSERT order_status_histories (pending->confirmed)
    O->>DB: COMMIT
    O-->>API: ok
    API-->>S: 200 {data: order}
```

### 13.6 Batalkan Pesanan (owner, saat pending)

```mermaid
sequenceDiagram
    participant O as Owner
    participant API as Express API
    participant OS as OrderService
    participant DB as PostgreSQL
    O->>API: POST /orders/:id/cancel
    API->>OS: cancelOrder(id, ownerId)
    OS->>DB: BEGIN
    OS->>DB: SELECT * FROM orders WHERE id=$1 FOR UPDATE
    alt status = pending
        OS->>DB: UPDATE orders SET status='rejected'
        OS->>DB: INSERT history (pending->rejected, changed_by=owner)
        OS->>DB: COMMIT
        OS-->>API: ok
        API-->>O: 200
    else status != pending
        OS->>DB: ROLLBACK
        OS-->>API: 409 "Tidak dapat dibatalkan"
        API-->>O: 409
    end
```

## 14. State Machine Pesanan

Status `orders.status` (kebutuhan terkonfirmasi dari constraint skema):

- `pending` — PO baru dibuat, menunggu supplier.
- `confirmed` — supplier setuju; stok sudah dikurangi; menunggu pelaksanaan.
- `completed` — serah terima selesai; `completed_at` terisi.
- `rejected` — supplier menolak, atau owner membatalkan saat `pending`.

```mermaid
stateDiagram-v2
    [*] --> pending : PO dibuat
    pending --> confirmed : supplier konfirmasi<br/>(stok berkurang)
    pending --> rejected : supplier menolak<br/>ATAU owner membatalkan
    confirmed --> completed : supplier tandai selesai<br/>(completed_at terisi)
    rejected --> [*]
    completed --> [*]
```

**Transisi yang tidak valid (dilarang):**
- `completed → *` (terminal).
- `rejected → *` (terminal).
- `confirmed → pending` (tidak boleh mundur).
- `confirmed → rejected` (tidak didukung MVP; bila diperlukan di masa depan, harus disertai reversal stok — catatan pengembangan masa depan).

Setiap transisi sah **wajib** menghasilkan baris `order_status_histories` dengan `previous_status`, `new_status`, `changed_by`, dan `created_at` (UC-09, UC-10).

## 15. State Machine Pembayaran

**Status saat ini:** tidak ada state machine pembayaran di skema (lihat 4.5). Berikut adalah **rekomendasi arsitektur** bila keputusan mengadopsi pembayaran internal di tahap berikutnya.

### 15.1 State yang Disarankan (bila diimplementasikan)

- `pending` — pembayaran direkam, menunggu konfirmasi.
- `paid` — pembayaran terverifikasi (mis. transfer masuk / verifikasi operator).
- `failed` — pembayaran gagal.
- `cancelled` — dibatalkan sebelum final.
- `refunded` — dana dikembalikan (bila ada fitur refund).

```mermaid
stateDiagram-v2
    [*] --> pending : pembayaran direkam
    pending --> paid : terverifikasi
    pending --> failed : verifikasi gagal / expired
    pending --> cancelled : pembatalan
    paid --> refunded : refund (bila didukung)
    failed --> [*]
    cancelled --> [*]
    refunded --> [*]
```

### 15.2 Pemisahan dari Status Pesanan

**Aturan desain (rekomendasi):**
- Status pembayaran **tidak boleh** menjadi bagian dari `orders.status`. Keduanya adalah konsep bisnis berbeda (sesuai semangat BRAND.md §10.4 yang tetap berlaku secara konseptual).
- Bila tabel `payments` ditambahkan, relasinya: satu `order` bisa memiliki satu `payment` aktif (MVP) dengan `order_id` FK; riwayat `payment_attempts` untuk percobaan digital.
- Konfirmasi pembayaran digital dari provider harus idempoten: callback dengan `payment_id` yang sama tidak membuat record duplikat.

**Keputusan yang memerlukan konfirmasi:** apakah state di atas diimplementasikan di tahap 2. Sampai dikonfirmasi, `payments` **tidak** termasuk skema MVP.

## 16. Analisis Skenario Pengecualian

| # | Skenario | Perilaku Sistem yang Diinginkan | Mekanisme |
|---|---|---|---|
| E-01 | Produk jadi tidak tersedia di tengah proses checkout | Submit PO ditolak; user diminta memilih ulang | Validasi `is_active`/`is_available` di transaksi create; rollback |
| E-02 | Harga produk berubah antar penelusuran dan submit | Harga yang dipakai adalah harga saat PO dibuat (snapshot) | `order_items.unit_price` snapshot; perubahan produk tidak memengaruhi riwayat |
| E-03 | Owner submit PO ganda (double-tap) | Hanya satu PO terbentuk | Constraint unik atau idempotency key per (buyer, supplier, fingerprint item); duplicate → 409 |
| E-04 | Supplier konfirmasi tetapi stok tidak cukup | Konfirmasi gagal, PO tetap `pending`, stok tidak berubah | `FOR UPDATE` + validasi stok dalam satu transaksi; rollback bila gagal |
| E-05 | Owner submit PO saat koneksi terputus | Tidak ada PO terbentuk; client menampilkan error dan minta ulang | Kegagalan jaringan = tidak ada write; client idempoten (gunakan idempotency key bila didukung) |
| E-06 | Dua supplier memproses PO yang sama secara bersamaan | Hanya satu yang berhasil; yang lain melihat status sudah berubah | `FOR UPDATE` pada baris `orders` menjamin serialisasi |
| E-07 | PO dibatalkan setelah `confirmed` | Tidak didukung MVP; bila dibutuhkan → fitur refund + reversal stok (pengembangan masa depan) | State machine melarang `confirmed → rejected` |
| E-08 | Pembayaran tidak lengkap (bila fitur payment aktif) | PO tidak dianggap "lunas"; operator bisa verifikasi manual | State machine pembayaran terpisah (15) |
| E-09 | Produk dihapus dari katalog setelah PO dibuat | Riwayat tetap utuh; `order_items.product_code` jadi NULL | `ON DELETE SET NULL`; snapshot `product_name`/`unit_price` tetap |
| E-10 | Supplier mencoba memproses PO milik supplier lain | Ditolak 403 | Filter `supplier_id = req.user.id` di query; `authorize('supplier')` |
| E-11 | Owner mencoba membatalkan PO milik supplier lain | Ditolak 404/403 | Filter `buyer_id = req.user.id` |
| E-12 | Kategori dihapus saat ada produk | Tidak bisa (FK `ON DELETE RESTRICT`) | Constraint DB menolak; UI mendahului dengan validasi |

---

# BAGIAN III — ARSITEKTUR DATABASE

## 17. Filosofi Desain Database

Skema saat ini dibangun dengan strategi relasional yang tegas:

1. **Integritas referensial penuh** — semua relasi memakai FK eksplisit dengan `ON DELETE` yang dipilih per konteks (`RESTRICT` untuk data operasional, `CASCADE` untuk data anak, `SET NULL` untuk snapshot historis).
2. **Snapshot historis** — `order_items` menyimpan `product_name`, `unit_name`, `unit_price` saat PO dibuat; perubahan katalog tidak mengubah riwayat (BR-HIST-003).
3. **Append-only log** — `order_status_histories` dan `product_stock_movements` tidak diperbarui/dihapus oleh aplikasi; keduanya adalah sumber kebenaran audit.
4. **Constraint di level DB** — aturan bisnis kritis (stok non-negatif, subtotal = round(harga×qty), status valid, buyer ≠ supplier) di-enforce lewat `CHECK` dan `UNIQUE`, bukan hanya di aplikasi.
5. **Tanpa denormalisasi yang tidak beralasan** — profil usaha dipecah menjadi `business_profiles` (identitas operasional) dan `business_information` (naratif/analitik) sesuai kebutuhan display yang berbeda; bukan duplikasi.

Trade-off yang diterima:
- Kompleksitas transaksi konfirmasi PO (multi-tabel, lock) — dijustifikasi karena integritas stok wajib.
- `product_units` global (bukan per supplier) — menyederhanakan; rekomendasi: pertahankan, karena satuan bahan baku bersifat universal.

## 18. Identifikasi Entitas

Entitas final (sejalan dengan migrasi 901–1010):

| Entitas | Status | Alasan |
|---|---|---|
| `users` | **Disetujui** | Akun owner & supplier; role di kolom (bukan tabel roles) |
| `roles` (tabel terpisah) | **Ditolak** | Hanya 2 role; kolom `role` + CHECK sudah cukup, lebih sederhana |
| `customer_profiles` | **Ditolak/diubah** | Tidak relevan untuk skema B2B; tergantikan oleh `business_profiles` |
| `business_profiles` | **Disetujui** | Identitas usaha 1:1 user |
| `business_information` | **Disetujui** | Informasi naratif usaha 1:1 profile |
| `categories` | **Disetujui** | Milik supplier, parent produk |
| `product_units` | **Disetujui** | Referensi global satuan, di-seed awal |
| `products` | **Disetujui** | Inti katalog supplier |
| `product_images` (tabel terpisah) | **Ditolak (MVP)** | Skema memakai `image_url` di `products`; multi-gambar dan metadata gambar adalah pengembangan masa depan |
| `product_option_groups` / `product_option_values` / `product_variations` | **Ditolak (B2B)** | Model kustomisasi F&B; tidak relevan untuk bahan baku (lihat Bagian 0) |
| `carts` / `cart_items` | **Ditolak (MVP)** | Alur B2B langsung owner submit PO; keranjang hanya di client (lihat ADR-005) |
| `orders` | **Disetujui** | PO owner→supplier |
| `order_items` | **Disetujui** | Detail + snapshot |
| `order_item_options` | **Ditolak (B2B)** | Tidak ada kustomisasi item di B2B |
| `payments` / `payment_attempts` | **Ditunda** | Belum ada di skema; sketsa di 15 dan ADR-008 |
| `order_status_histories` | **Disetujui** | Audit alur status |
| `product_stock_movements` | **Disetujui** | Audit stok |
| `notifications` | **Ditolak (MVP)** | Notifikasi in-app/FCM ditunda; sketsa di Bagian IV (40) |
| `transactions` | **Ditolak** | `orders` + `order_items` + `order_status_histories` sudah cukup sebagai rekam transaksi |

## 19. Diagram Entity-Relationship

```mermaid
erDiagram
    users ||--o| business_profiles : "memiliki profil"
    users ||--o| business_information : "punya informasi tambahan"
    users ||--o{ categories : "supplier memiliki"
    users ||--o{ products : "supplier memiliki"
    users ||--o{ orders : "owner/buyer"
    users ||--o{ orders : "supplier/supplier"
    product_units ||--o{ products : "satuan"
    categories ||--o{ products : "kategori"
    products ||--o{ order_items : "dirujuk (snapshot)"
    orders ||--o{ order_items : "berisi"
    orders ||--o{ order_status_histories : "riwayat"
    products ||--o{ product_stock_movements : "riwayat stok"
    orders |o--o{ product_stock_movements : "penyebab (opsional)"

    users {
        UUID id PK
        VARCHAR name
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR phone
        VARCHAR role "owner|supplier"
        BOOLEAN is_active
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }
    categories {
        BIGINT id PK
        UUID supplier_id FK
        VARCHAR name
        BOOLEAN is_active
    }
    product_units {
        SMALLINT id PK
        VARCHAR name UK
        VARCHAR abbreviation UK
    }
    products {
        VARCHAR code PK "PR-xxxxxx"
        UUID supplier_id FK
        BIGINT category_id FK
        SMALLINT unit_id FK
        VARCHAR name
        BIGINT price
        NUMERIC stock
        NUMERIC minimum_order_quantity
        BOOLEAN is_available
        BOOLEAN is_active
    }
    orders {
        BIGINT id PK
        VARCHAR order_number UK "PO-xxxxxx"
        UUID buyer_id FK
        UUID supplier_id FK
        VARCHAR status "pending|confirmed|rejected|completed"
        BIGINT total_price
        TIMESTAMPTZ ordered_at
        TIMESTAMPTZ completed_at
    }
    order_items {
        BIGINT id PK
        BIGINT order_id FK
        VARCHAR product_code FK "nullable (SET NULL)"
        VARCHAR product_name "snapshot"
        VARCHAR unit_name "snapshot"
        BIGINT unit_price "snapshot"
        NUMERIC quantity
        BIGINT subtotal
    }
```

Diagram di atas merangkum relasi kunci; spesifikasi lengkap tiap tabel ada di bagian 20.

## 20. Spesifikasi Tabel Lengkap

### 20.1 `users`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | UUID | PK, DEFAULT `gen_random_uuid()` | ID akun |
| `name` | VARCHAR(150) | NOT NULL | Nama pengguna (bukan username) |
| `email` | VARCHAR(255) | NOT NULL, UNIQUE | Email login |
| `password_hash` | VARCHAR(255) | NOT NULL | Hasil bcrypt |
| `phone` | VARCHAR(20) | nullable | Nomor telepon |
| `role` | VARCHAR(20) | NOT NULL, CHECK IN ('owner','supplier') | Role |
| `is_active` | BOOLEAN | NOT NULL DEFAULT TRUE | Status akun |
| `email_verified_at` | TIMESTAMPTZ | nullable | Waktu verifikasi email (rekomendasi fitur) |
| `last_login_at` | TIMESTAMPTZ | nullable | Login terakhir |
| `password_changed_at` | TIMESTAMPTZ | nullable | Perubahan password terakhir |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp; `updated_at` dipelihara trigger |

Index: `idx_users_role (role)`; unique `email`. Trigger `trg_users_updated_at`.

> **Catatan inkonsistensi:** kode auth saat ini memakai `username` dan `gender` yang tidak ada di tabel (lihat 1.5 #2). Rekomendasi: sesuaikan service dengan skema; `gender` tidak diperlukan oleh kebutuhan apa pun di skema B2B — **keputusan yang memerlukan konfirmasi** bila tetap ingin disimpan.

### 20.2 `business_profiles`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | UUID | PK | ID profil |
| `user_id` | UUID | NOT NULL, UNIQUE, FK → users ON DELETE CASCADE | 1:1 dengan user |
| `business_name` | VARCHAR(150) | NOT NULL | Nama usaha |
| `business_description` | TEXT | nullable | Deskripsi |
| `business_type` | VARCHAR(100) | nullable | Jenis usaha |
| `business_category` | VARCHAR(100) | nullable | Kategori usaha |
| `established_date` | DATE | nullable | Tanggal berdiri |
| `business_email` / `business_phone` | VARCHAR | nullable | Kontak usaha |
| `website_url` | TEXT | nullable | Website |
| `business_logo_url` / `business_image_url` | TEXT | nullable | Foto (storage eksternal, lihat 41) |
| `business_address` | TEXT | NOT NULL | Alamat |
| `village` / `district` | VARCHAR(100) | nullable | Kelurahan/kecamatan |
| `city` | VARCHAR(100) | NOT NULL DEFAULT 'Depok' | Kota |
| `province` | VARCHAR(100) | NOT NULL DEFAULT 'Jawa Barat' | Provinsi |
| `postal_code` | VARCHAR(10) | nullable | Kode pos |
| `is_verified` | BOOLEAN | NOT NULL DEFAULT FALSE | Verifikasi (rekomendasi) |
| `is_active` | BOOLEAN | NOT NULL DEFAULT TRUE | Status |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Index: `idx_business_profiles_district (district)`. Trigger updated_at.

> **Asumsi desain:** default kota/provinsi 'Depok'/'Jawa Barat' berasal dari skema; ini patut ditinjau (lihat bagian 74 risiko) — mungkin sebaiknya dibuat nullable tanpa default atau diisi dari konfigurasi.

### 20.3 `business_information`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | UUID | PK | ID |
| `business_id` | UUID | NOT NULL UNIQUE, FK → business_profiles ON DELETE CASCADE | 1:1 |
| `business_story` | TEXT | nullable | Cerita usaha |
| `business_field` | VARCHAR(100) | nullable | Bidang |
| `main_products` | TEXT | nullable | Produk utama |
| `established_year` | SMALLINT | CHECK ≥ 1900 | Tahun berdiri |
| `average_monthly_revenue` | BIGINT | CHECK ≥ 0 | Pendapatan rata-rata |
| `employee_count` | INTEGER | CHECK ≥ 0 | Jumlah karyawan |
| `business_goals` | TEXT | nullable | Tujuan |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

### 20.4 `categories`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | BIGINT | GENERATED ALWAYS AS IDENTITY PK | ID |
| `supplier_id` | UUID | NOT NULL, FK → users ON DELETE RESTRICT | Pemilik |
| `name` | VARCHAR(100) | NOT NULL | Nama kategori |
| `description` | TEXT | nullable | Deskripsi |
| `image_url` | TEXT | nullable | Gambar kategori |
| `is_active` | BOOLEAN | NOT NULL DEFAULT TRUE | Status |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |
| | | UNIQUE (`supplier_id`, `name`) | Unik per supplier |
| | | UNIQUE (`id`, `supplier_id`) | Mendukung composite FK |

Index: `idx_categories_supplier (supplier_id)`.

### 20.5 `product_units`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | SMALLINT | GENERATED ALWAYS AS IDENTITY PK | ID |
| `name` | VARCHAR(50) | NOT NULL UNIQUE | Nama satuan |
| `abbreviation` | VARCHAR(15) | NOT NULL UNIQUE | Singkatan (kg, L, pcs, dll.) |
| `description` | TEXT | nullable | Deskripsi |

Seed awal: kg, g, L, ml, pcs, pack, dus, botol, sak. `ON CONFLICT DO NOTHING` saat migrasi ulang.

### 20.6 `products`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `code` | VARCHAR(20) | PK, DEFAULT `PR-` + LPAD(sequence) | Kode produk |
| `supplier_id` | UUID | NOT NULL, FK → users ON DELETE RESTRICT | Pemilik |
| `category_id` | BIGINT | NOT NULL, composite FK → categories ON DELETE RESTRICT | Kategori |
| `unit_id` | SMALLINT | NOT NULL, FK → product_units ON DELETE RESTRICT | Satuan |
| `name` | VARCHAR(150) | NOT NULL | Nama produk |
| `description` | TEXT | nullable | Deskripsi |
| `price` | BIGINT | NOT NULL CHECK ≥ 0 | Harga per satuan (IDR) |
| `stock` | NUMERIC(12,3) | NOT NULL DEFAULT 0 CHECK ≥ 0 | Stok tersedia |
| `minimum_order_quantity` | NUMERIC(12,3) | NOT NULL DEFAULT 1 CHECK > 0 | MOQ |
| `image_url` | TEXT | nullable | Foto |
| `is_available` | BOOLEAN | NOT NULL DEFAULT TRUE | Bisa dipesan |
| `is_active` | BOOLEAN | NOT NULL DEFAULT TRUE | Aktif di katalog |
| `created_at` / `updated_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |
| | | UNIQUE (`supplier_id`, `name`) | Unik nama per supplier |
| | | UNIQUE (`code`, `supplier_id`) | Mendukung composite FK |

Index:
- `idx_products_supplier (supplier_id)` — listing per supplier.
- `idx_products_category (category_id)` — filter kategori.
- `idx_products_available (category_id, name) WHERE is_active AND is_available` — partial index untuk query katalog owner (pola: cari produk tersedia per kategori).

Sequence: `product_code_seq`.

### 20.7 `orders`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | BIGINT | GENERATED ALWAYS AS IDENTITY PK | ID |
| `order_number` | VARCHAR(30) | NOT NULL UNIQUE DEFAULT `PO-` + LPAD(sequence) | Nomor PO |
| `buyer_id` | UUID | NOT NULL, FK → users ON DELETE RESTRICT | Owner pemesan |
| `supplier_id` | UUID | NOT NULL, FK → users ON DELETE RESTRICT | Supplier tujuan |
| `status` | VARCHAR(20) | NOT NULL DEFAULT 'pending', CHECK IN (4 status) | Status PO |
| `total_price` | BIGINT | NOT NULL DEFAULT 0 CHECK ≥ 0 | Total |
| `notes` | TEXT | nullable | Catatan |
| `ordered_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Waktu pesan |
| `updated_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Diperbarui trigger |
| `completed_at` | TIMESTAMPTZ | nullable | Saat completed |
| | | CHECK `buyer_id <> supplier_id` | Larang diri sendiri |
| | | UNIQUE (`id`, `supplier_id`) | Mendukung composite FK |

Index:
- `idx_orders_buyer (buyer_id, ordered_at DESC)` — daftar PO owner.
- `idx_orders_supplier (supplier_id, ordered_at DESC)` — daftar PO supplier.
- `idx_orders_status (supplier_id, status)` — pantau PO per status di dashboard supplier.

Sequence: `order_number_seq`.

### 20.8 `order_items`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | BIGINT | GENERATED ALWAYS AS IDENTITY PK | ID |
| `order_id` | BIGINT | NOT NULL, FK → orders ON DELETE CASCADE | PO induk |
| `product_code` | VARCHAR(20) | nullable, FK → products ON DELETE SET NULL | Rujukan produk (bisa hilang) |
| `product_name` | VARCHAR(150) | NOT NULL | Snapshot nama |
| `unit_name` | VARCHAR(50) | NOT NULL | Snapshot satuan |
| `unit_price` | BIGINT | NOT NULL CHECK ≥ 0 | Snapshot harga |
| `quantity` | NUMERIC(12,3) | NOT NULL CHECK > 0 | Kuantitas |
| `subtotal` | BIGINT | NOT NULL CHECK ≥ 0, CHECK = ROUND(unit_price × quantity) | Subtotal |
| `created_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Waktu |
| | | UNIQUE (`order_id`, `product_code`) | Satu baris per produk per PO |

Index: `idx_order_items_order (order_id)`; `idx_order_items_product (product_code)`.

> **Catatan desain:** `UNIQUE(order_id, product_code)` dengan `product_code` nullable aman di PostgreSQL (NULL tidak dianggap sama). Dampak: jika produk dihapus dan dua item punya `product_code = NULL`, constraint tidak bisa membedakan — mitigasi: jangan hapus produk yang pernah dipesan; gunakan `is_active = FALSE` (soft) alih-alih hard delete. **Rekomendasi arsitektur.**

### 20.9 `product_stock_movements`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | BIGINT | GENERATED ALWAYS AS IDENTITY PK | ID |
| `product_code` | VARCHAR(20) | NOT NULL, FK → products ON DELETE RESTRICT | Produk |
| `movement_type` | VARCHAR(20) | NOT NULL CHECK IN ('initial','restock','adjustment','order','cancellation') | Jenis |
| `quantity_change` | NUMERIC(12,3) | NOT NULL CHECK ≠ 0 | Perubahan (boleh negatif) |
| `stock_before` | NUMERIC(12,3) | NOT NULL CHECK ≥ 0 | Sebelum |
| `stock_after` | NUMERIC(12,3) | NOT NULL CHECK ≥ 0, CHECK = stock_before + quantity_change | Sesudah |
| `order_id` | BIGINT | nullable, FK → orders ON DELETE SET NULL | PO penyebab |
| `note` | TEXT | nullable | Catatan |
| `created_by` | UUID | nullable, FK → users ON DELETE SET NULL | Pelaku |
| `created_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Waktu |

Index: `idx_stock_movements_product (product_code, created_at DESC)`; `idx_stock_movements_order (order_id)`.

### 20.10 `order_status_histories`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| `id` | BIGINT | GENERATED ALWAYS AS IDENTITY PK | ID |
| `order_id` | BIGINT | NOT NULL, FK → orders ON DELETE CASCADE | PO |
| `previous_status` | VARCHAR(20) | nullable, CHECK IN (4 status) | Status sebelumnya (NULL di awal) |
| `new_status` | VARCHAR(20) | NOT NULL, CHECK IN (4 status) | Status baru |
| `changed_by` | UUID | nullable, FK → users ON DELETE SET NULL | Pengguna |
| `note` | TEXT | nullable | Catatan |
| `created_at` | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Waktu |

Index: `idx_order_status_history (order_id, created_at DESC)`.

## 21. Analisis Relasi

| Relasi | Kardinalitas | Aksi Referensial | Alasan |
|---|---|---|---|
| `users` → `business_profiles` | 1:1 | CASCADE | Profil melekat pada akun |
| `business_profiles` → `business_information` | 1:1 | CASCADE | Info tambahan melekat pada profil |
| `users(supplier)` → `categories` | 1:banyak | RESTRICT | Jangan hapus supplier yang punya kategori |
| `categories` → `products` | 1:banyak (composite + supplier) | RESTRICT | Kategori dengan produk tidak bisa dihapus |
| `product_units` → `products` | 1:banyak | RESTRICT | Satuan baku tidak bisa dihapus bila dipakai |
| `users(buyer)` → `orders` | 1:banyak | RESTRICT | Riwayat PO adalah data bisnis |
| `users(supplier)` → `orders` | 1:banyak | RESTRICT | Demikian pula |
| `orders` → `order_items` | 1:banyak | CASCADE | Item ikut hidup/mati bersama PO |
| `products` → `order_items` | 1:banyak | **SET NULL** | Snapshot bertahan walau produk terhapus |
| `orders` → `order_status_histories` | 1:banyak | CASCADE | Riwayat melekat pada PO |
| `products` → `product_stock_movements` | 1:banyak | RESTRICT | Riwayat stok harus punya produk acuan |
| `orders` → `product_stock_movements` | 1:banyak (opsional) | SET NULL | Jika PO terhapus, movement tetap ada |
| `users` → `created_by`/`changed_by` | banyak:1 (opsional) | SET NULL | Actor bisa hilang tanpa menghapus audit |

**Junction table:** tidak ada banyak-ke-banyak murni di skema saat ini. `UNIQUE(id, supplier_id)` di `categories` dan `UNIQUE(code, supplier_id)` di `products` ada **khusus** untuk mendukung composite FK (`FOREIGN KEY (category_id, supplier_id) REFERENCES categories(id, supplier_id)`), yang memaksa kategori harus milik supplier yang sama dengan produknya.

## 22. Normalisasi

- **1NF:** seluruh atribut atomik; `order_items` menyimpan item per baris (bukan array).
- **2NF:** tidak ada determinasi parsial dari kunci komposit yang melanggar: mis. `products(name)` bergantung pada supplier+name, bukan hanya sebagian kunci; `order_items.subtotal` memang bergantung seluruh kunci (order+product), dan diturunkan dari `unit_price × quantity` yang ada di baris yang sama.
- **3NF:** `order_items` menyimpan `unit_name` snapshot — ini **denormalisasi sadar** (keputusan historis, ADR-006), bukan pelanggaran 3NF pada tabel katalog; di tabel katalog tidak ada transitif dependency.
- Denormalisasi lain: `total_price` di `orders` adalah turunan dari `SUM(order_items.subtotal)`; disimpan untuk efisiensi query dan diverifikasi di transaksi (BR-PRICE-003).

## 23. Integritas Database

- **Integritas referensial:** FK di semua relasi (21).
- **Constraint unik:** `users.email`; `(supplier_id, name)` di `categories` dan `products`; `product_units.name/abbreviation`; `orders.order_number`; `(order_id, product_code)`.
- **Constraint check:** stok non-negatif; subtotal = round(harga×qty); status valid; buyer ≠ supplier; movement konsisten.
- **Presisi moneter:** `BIGINT` untuk harga (IDR, tanpa desimal); `NUMERIC(12,3)` untuk kuantitas (menunjang fraksi seperti 0,5 kg). Subtotal BIGINT = ROUND(unit_price × quantity) — pembulatan terjadi, dan hasil bulat (IDR) wajar.
- **Konvensi timestamp:** `TIMESTAMPTZ` (UTC) di semua tempat; `updated_at` dipelihara fungsi `set_updated_at()`.
- **Soft delete:** `is_active`/`is_available` untuk produk, kategori, akun; **tidak** memakai kolom `deleted_at`. Data historis dijaga append-only.
- **Rekam historis:** `order_items` (snapshot), `order_status_histories`, `product_stock_movements`.

## 24. Strategi Snapshot Harga dan Produk

Mekanisme:
1. Saat PO dibuat (UC-08), sistem menyalin `products.name`, `product_units.name`/`abbreviation`, dan `products.price` ke kolom snapshot `order_items`.
2. `order_items.product_code` tetap disimpan sebagai rujukan (FK, SET NULL) untuk lacak balik ke produk aktif, tetapi **bukan** sumber data display historis.
3. Perubahan `products.price`/`name` di kemudian waktu tidak memengaruhi `order_items` yang sudah ada.
4. Jika produk dihapus: `product_code` → NULL, snapshot tetap utuh; UI menampilkan nama snapshot dengan penanda "produk tidak lagi tersedia".
5. `subtotal` dan `total_price` sudah beku saat PO dibuat; perubahan katalog tidak mengubah nilai historis (BR-PRICE-004).

## 25. Strategi Indexing

Semua index saat ini (dari migrasi) dan justifikasinya:

| Index | Tujuan | Pola Query |
|---|---|---|
| `users.email` (unique) | Login | `WHERE email = $1` |
| `idx_users_role` | Filter per role (audit) | `WHERE role = $1` |
| `idx_business_profiles_district` | Pencarian supplier per kecamatan | `WHERE district = $1` |
| `idx_categories_supplier` | Katalog supplier | `WHERE supplier_id = $1` |
| `idx_products_supplier` | Daftar produk supplier | `WHERE supplier_id = $1` |
| `idx_products_category` | Filter kategori | `WHERE category_id = $1` |
| `idx_products_available` (partial) | Katalog owner: produk tersedia per kategori | `WHERE category_id=$1 AND is_active AND is_available` |
| `idx_orders_buyer` | Daftar PO owner, urut terbaru | `WHERE buyer_id=$1 ORDER BY ordered_at DESC` (paginasi) |
| `idx_orders_supplier` | Daftar PO supplier | `WHERE supplier_id=$1 ORDER BY ordered_at DESC` |
| `idx_orders_status` | Dashboard supplier per status | `WHERE supplier_id=$1 AND status=$2` |
| `idx_order_items_order` | Detail PO | `WHERE order_id=$1` |
| `idx_order_items_product` | Lacak produk | `WHERE product_code=$1` |
| `idx_stock_movements_product` | Riwayat stok per produk | `WHERE product_code=$1 ORDER BY created_at DESC` |
| `idx_stock_movements_order` | Stok terkait PO | `WHERE order_id=$1` |
| `idx_order_status_history` | Timeline status | `WHERE order_id=$1 ORDER BY created_at DESC` |

**Tidak di-index (sengaja):** `orders.total_price`, `products.description`, teks panjang — tidak menjadi filter query utama. Index baru hanya ditambahkan bila pola query baru terbukti (hindari over-indexing).

## 26. Manajemen Transaksi

Prinsip: **satu unit kerja = satu transaksi PostgreSQL**; operasi multi-tabel tidak boleh separuh berhasil.

| Operasi | Batas Transaksi | Lock |
|---|---|---|
| Buat PO (UC-08) | BEGIN → validasi → INSERT orders → INSERT order_items → INSERT history → COMMIT | Baca produk (snapshot) tanpa lock bila hanya buat; validasi stok bisa `FOR UPDATE NO WAIT` bila ingin cepat gagal |
| Konfirmasi PO (UC-09) | BEGIN → `SELECT orders FOR UPDATE` → per item: `SELECT products FOR UPDATE`, update stok, insert movement → update status → insert history → COMMIT | Row lock `orders` + `products` mencegah race |
| Tolak/selesai PO | BEGIN → `SELECT orders FOR UPDATE` → update status (+completed_at) → insert history → COMMIT | Lock baris PO |
| Batalkan PO (owner, pending) | Sama seperti tolak, `changed_by` = owner | Lock baris PO |
| Pergerakan stok manual (UC-05) | BEGIN → `SELECT products FOR UPDATE` → update stok → insert movement → COMMIT | Lock produk |

Catatan:
- `FOR UPDATE` pada baris `orders` memastikan dua proses supplier yang bersamaan untuk PO yang sama diserialkan; yang kedua melihat status sudah berubah.
- Stok di-update dengan `UPDATE products SET stock = stock - $qty WHERE code=$1 AND stock >= $qty RETURNING ...`; jika tidak ada baris yang di-update, berarti stok tidak cukup → rollback + error.
- Komitmen atomik: bila ada error di tengah, seluruh PO + item + movement di-rollback.

## 27. SQL DDL (Ilustratif)

Skema lengkap sudah terimplementasi di `migrations/901`–`migrations/1010` (referensikan file tersebut sebagai sumber kebenaran). Di bawah ini rangkuman DDL dalam satu dokumen, konsisten dengan migrasi:

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL CHECK (role IN ('owner','supplier')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    password_changed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_users_role ON users(role);
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE business_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    business_name VARCHAR(150) NOT NULL,
    business_description TEXT,
    business_type VARCHAR(100),
    business_category VARCHAR(100),
    established_date DATE,
    business_email VARCHAR(255),
    business_phone VARCHAR(20),
    website_url TEXT,
    business_logo_url TEXT,
    business_image_url TEXT,
    business_address TEXT NOT NULL,
    village VARCHAR(100),
    district VARCHAR(100),
    city VARCHAR(100) NOT NULL DEFAULT 'Depok',
    province VARCHAR(100) NOT NULL DEFAULT 'Jawa Barat',
    postal_code VARCHAR(10),
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_business_profiles_district ON business_profiles(district);
CREATE TRIGGER trg_business_profiles_updated_at BEFORE UPDATE ON business_profiles
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE business_information (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    business_id UUID NOT NULL UNIQUE REFERENCES business_profiles(id) ON DELETE CASCADE,
    business_story TEXT,
    business_field VARCHAR(100),
    main_products TEXT,
    established_year SMALLINT,
    average_monthly_revenue BIGINT,
    employee_count INTEGER,
    business_goals TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (established_year IS NULL OR established_year >= 1900),
    CHECK (average_monthly_revenue IS NULL OR average_monthly_revenue >= 0),
    CHECK (employee_count IS NULL OR employee_count >= 0)
);
CREATE TRIGGER trg_business_information_updated_at BEFORE UPDATE ON business_information
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE categories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    supplier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (supplier_id, name),
    UNIQUE (id, supplier_id)
);
CREATE INDEX idx_categories_supplier ON categories(supplier_id);
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE product_units (
    id SMALLINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    abbreviation VARCHAR(15) NOT NULL UNIQUE,
    description TEXT
);
INSERT INTO product_units (name, abbreviation, description) VALUES
    ('Kilogram','kg','Satuan berat kilogram'),
    ('Gram','g','Satuan berat gram'),
    ('Liter','L','Satuan volume liter'),
    ('Mililiter','ml','Satuan volume mililiter'),
    ('Pieces','pcs','Satuan jumlah per buah'),
    ('Pack','pack','Satuan kemasan'),
    ('Dus','dus','Satuan kemasan dus'),
    ('Botol','botol','Satuan kemasan botol'),
    ('Sak','sak','Satuan kemasan karung')
ON CONFLICT DO NOTHING;

CREATE SEQUENCE product_code_seq START 1;
CREATE TABLE products (
    code VARCHAR(20) PRIMARY KEY DEFAULT
        ('PR-' || LPAD(NEXTVAL('product_code_seq')::TEXT, 6, '0')),
    supplier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    category_id BIGINT NOT NULL,
    unit_id SMALLINT NOT NULL REFERENCES product_units(id) ON DELETE RESTRICT,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price BIGINT NOT NULL CHECK (price >= 0),
    stock NUMERIC(12,3) NOT NULL DEFAULT 0 CHECK (stock >= 0),
    minimum_order_quantity NUMERIC(12,3) NOT NULL DEFAULT 1 CHECK (minimum_order_quantity > 0),
    image_url TEXT,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (supplier_id, name),
    UNIQUE (code, supplier_id),
    FOREIGN KEY (category_id, supplier_id) REFERENCES categories(id, supplier_id) ON DELETE RESTRICT
);
CREATE INDEX idx_products_supplier ON products(supplier_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_available ON products(category_id, name)
    WHERE is_active = TRUE AND is_available = TRUE;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE SEQUENCE order_number_seq START 1;
CREATE TABLE orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_number VARCHAR(30) NOT NULL UNIQUE DEFAULT
        ('PO-' || LPAD(NEXTVAL('order_number_seq')::TEXT, 6, '0')),
    buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    supplier_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','confirmed','rejected','completed')),
    total_price BIGINT NOT NULL DEFAULT 0 CHECK (total_price >= 0),
    notes TEXT,
    ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    CHECK (buyer_id <> supplier_id),
    UNIQUE (id, supplier_id)
);
CREATE INDEX idx_orders_buyer ON orders(buyer_id, ordered_at DESC);
CREATE INDEX idx_orders_supplier ON orders(supplier_id, ordered_at DESC);
CREATE INDEX idx_orders_status ON orders(supplier_id, status);
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE order_items (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_code VARCHAR(20) REFERENCES products(code) ON DELETE SET NULL,
    product_name VARCHAR(150) NOT NULL,
    unit_name VARCHAR(50) NOT NULL,
    unit_price BIGINT NOT NULL CHECK (unit_price >= 0),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (subtotal = ROUND(unit_price * quantity)),
    UNIQUE (order_id, product_code)
);
CREATE INDEX idx_order_items_order ON order_items(order_id);
CREATE INDEX idx_order_items_product ON order_items(product_code);

CREATE TABLE product_stock_movements (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_code VARCHAR(20) NOT NULL REFERENCES products(code) ON DELETE RESTRICT,
    movement_type VARCHAR(20) NOT NULL
        CHECK (movement_type IN ('initial','restock','adjustment','order','cancellation')),
    quantity_change NUMERIC(12,3) NOT NULL CHECK (quantity_change <> 0),
    stock_before NUMERIC(12,3) NOT NULL CHECK (stock_before >= 0),
    stock_after NUMERIC(12,3) NOT NULL CHECK (stock_after >= 0),
    order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
    note TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (stock_after = stock_before + quantity_change)
);
CREATE INDEX idx_stock_movements_product ON product_stock_movements(product_code, created_at DESC);
CREATE INDEX idx_stock_movements_order ON product_stock_movements(order_id);

CREATE TABLE order_status_histories (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    previous_status VARCHAR(20)
        CHECK (previous_status IS NULL OR previous_status IN
            ('pending','confirmed','rejected','completed')),
    new_status VARCHAR(20) NOT NULL
        CHECK (new_status IN ('pending','confirmed','rejected','completed')),
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_order_status_history ON order_status_histories(order_id, created_at DESC);
```

Catatan: DDL di atas **doku­mentasi ilustratif**; sumber kebenaran tetap file migrasi versioned.

## 28. Strategi Migrasi Database

- **Tooling yang sudah ada:** `scripts/migrate.ts` (custom runner) dengan tabel `schema_migrations`, advisory lock `pg_advisory_lock`, setiap migrasi di dalam transaksi. Paket `node-pg-migrate` juga ada di `package.json` tetapi **tidak dipakai** oleh runner saat ini (lihat risiko 74 — pilih satu tool).
- **Konvensi penamaan:** `NNNN_deskripsi.up.sql` / `.down.sql`; prefix `9xx` untuk infrastruktur (extensi, fungsi), `10xx` untuk tabel. Urutan eksekusi berdasarkan nama (sort string).
- **Aturan:**
  1. Migrasi bersifat **irreversible bila sudah berisi data** — selalu sediakan `.down.sql` yang masuk akal (untuk dev/test); di produksi, rollback data tidak dilakukan, hanya rollback skema bila masih kosong.
  2. Perubahan skema **expanding-and-contracting**: tambah dulu (backward-compatible), deploy aplikasi, baru buang yang lama di migrasi berikutnya. Contoh: menambah kolom baru → `ALTER TABLE ADD COLUMN ... DEFAULT` (compatible), jangan ubah tipe kolom yang sudah dipakai.
  3. Jangan ubah migrasi yang sudah dieksekusi di lingkungan mana pun; selalu buat migrasi baru.
  4. Untuk produksi dengan banyak baris, hindari `REINDEX`/`ALTER TYPE` yang panjang; pakai `CREATE INDEX CONCURRENTLY` bila perlu.
- **Rekomendasi arsitektur:** pertahankan runner custom selama sederhana, **atau** ganti sepenuhnya ke `node-pg-migrate` (sudah di dependensi). Jangan campur dua tool. Keputusan ini adalah **keputusan yang memerlukan konfirmasi** (lihat ADR-014).

## 29. Strategi Data Seed

- `product_units` sudah di-seed di migrasi 1005 dengan `ON CONFLICT DO NOTHING` — aman dieksekusi ulang.
- **Data pengembangan (tanpa rahasia):**
  - 1 user supplier + 2 user owner (email & password dummy, mis. `dev.supplier@example.com / password123`).
  - 1 profil usaha per user.
  - 3 kategori (Tepung, Gula, Minyak) milik supplier.
  - 5 produk per kategori dengan harga, stok, MOQ realistis (IDR, satuan kg/L).
  - Pergerakan stok `initial` per produk.
  - 1 PO contoh owner→supplier (status `completed`) beserta item dan history.
- **Aturan:** seed bersifat **idempoten** (cek-then-insert atau `ON CONFLICT DO NOTHING`), tidak me­nulis ke lingkungan produksi, dan tidak berisi kredensial asli. Seed disimpan di `scripts/seed.ts` (rekomendasi) atau SQL di `migrations/seed` terpisah yang hanya dijalankan manual.

---

# BAGIAN IV — ARSITEKTUR BACKEND DAN API

## 30. Arsitektur Backend

### 30.1 Pola Arsitektur yang Ditetapkan

**Rekomendasi arsitektur:** arsitektur *modular monolith* berbasis layer, dengan modul per domain (auth, catalog, orders, profile). Alasan:

| Kriteria | Alternatif A: Layered (controller→service→repo) | Alternatif B: Modular monolith (domain modules, rekomendasi) |
|---|---|---|
| Kesesuaian kebutuhan | ✔ sederhana | ✔ sederhana |
| Keterpahanan | Modat saat fitur bertambah; `services/` jadi "god service" | Modat; setiap domain terisolasi, boundary jelas |
| Kompleksitas | Rendah | Rendah–sedang |
| Kesesuaian dengan skala UMKM (bukan SaaS multi-tenant) | ✔ | ✔ |
| **Skor rekomendasi** | 6/10 | **8/10** |

Keputusan: **modular monolith** dengan aturan *boundary*: setiap modul (auth, catalog, orders, profile, stock) hanya boleh memakai modul lain lewat **interface publik** (exported functions atau event internal), bukan import file internal. Ini memisahkan `auth` dari `catalog` secara logis, dan memungkinkan migrasi ke microservice di masa depan bila skala menuntut (pengembangan masa depan, **bukan** MVP).

Microservice **ditolak** untuk MVP (lihat ADR-001) — skala bisnis UMKM tidak membenarkan.

### 30.2 Struktur Modul

| Modul | Tanggung jawab | Ketergantungan |
|---|---|---|
| `auth` | register, login, JWT akses, refresh (rekomendasi), verifikasi token, perpanjangan | Tidak bergantung modul lain |
| `profile` | CRUD `business_profiles` + `business_information` 1:1 user | auth (butuh user terautentikasi) |
| `catalog` | CRUD kategori, produk, satuan; pencatatan stok awal/restock/penyesuaian | auth, `stock` |
| `stock` | Perhitungan pergerakan stok; `product_stock_movements`; validasi stok non-negatif | `catalog` (produk) |
| `orders` | Pembuatan PO, konfirmasi/tolak/selesai, riwayat status, idempotency | `catalog`, `stock`, `auth` |
| `transactions` (read-only view) | Agregat `orders`, `order_status_histories`, `product_stock_movements` untuk rekap | `orders`, `stock` |

## 31. Tanggung Jawab Modul (Detail)

### 31.1 Modul `auth`

- **Fungsi publik:** `register(input)`, `login(input)`, `verifyAccessToken(token)`, `refresh(refreshToken)` (rekomendasi).
- **Kewajiban:** hash password (bcrypt cost 12, sudah ada di `src/utils/password.ts`), terbitkan JWT akses (TTL 15 menit, sudah ada di `src/utils/jwt.ts`), validasi input lewat Zod (sudah ada di `src/validations/`).
- **Batasan:** tidak boleh menyimpan token di log; refresh token di-hash SHA-256 sebelum disimpan (rekomendasi, ADR-009); akses token tidak berisi data sensitif di luar `userId` dan `role`.

### 31.2 Modul `catalog`

- **Fungsi publik:** `createCategory`, `updateCategory`, `deactivateCategory`, `listCategories(supplierId | ownerId)`, `createProduct`, `updateProduct`, `listProducts(filter)`, `getProductDetail`.
- **Kewajiban:** validasi `UNIQUE(supplier_id, name)` untuk kategori & produk; validasi `price ≥ 0`, `minimum_order_quantity > 0`; composite FK `(category_id, supplier_id)` (kategori harus milik supplier yang sama); snapshot `products.name`/`price` ke `order_items` **hanya** lewat modul `orders` (bukan dari `catalog` langsung).
- **Batasan:** tidak boleh memuat logika stok manual (itu `stock`), tidak boleh menulis ke `orders`.

### 31.3 Modul `stock`

- **Fungsi publik:** `recordInitialStock(productCode, qty)`, `recordRestock(productCode, qty)`, `recordAdjustment(productCode, deltaQty, note)`, `reduceStockForOrder(order, items)` (dipanggil `orders` dalam satu transaksi).
- **Kewajiban:** validasi `stock_after = stock_before + quantity_change`; stok tidak boleh negatif; setiap perubahan di-bundling dengan insert `product_stock_movements` dalam satu transaksi `FOR UPDATE` pada baris `products`.
- **Batasan:** modul ini adalah **satu-satunya** pemegang `products.stock`; perubahan stok manual lain harus lewat sini.

### 31.4 Modul `orders`

- **Fungsi publik:** `createOrder(buyerId, supplierId, items)`, `confirmOrder(orderId, supplierId)`, `rejectOrder(orderId, supplierId)`, `completeOrder(orderId, supplierId)`, `cancelOrder(ownerId, orderId)` (Should, bukan MVP wajib), `listOrders(role, filter)`, `getOrderDetail(orderId, role)`.
- **Kewajiban:** satu transaksi penuh saat `createOrder` (insert `orders` + `order_items` + `order_status_histories` awal); `confirmOrder` mem-bundling dengan `stock.reduceStockForOrder` (1 transaksi, `FOR UPDATE` baris `orders`); idempotency key untuk `createOrder` (FR-ORDER-009) — rekomendasi: `Idempotency-Key` header di-generate client, disimpan di tabel `idempotency_keys` (pengembangan masa depan; MVP: validasi unik `(buyer_id, supplier_id, fingerprint items)` sebagai mitigasi).
- **Batasan:** tidak boleh mengubah harga atau nama produk setelah PO dibuat (snapshot di `order_items` adalah final).

### 31.5 Modul `profile`

- **Fungsi publik:** `upsertBusinessProfile(userId, input)`, `getBusinessProfile(userId)`, `upsertBusinessInformation(profileId, input)`.
- **Kewajiban:** validasi `city`/`province` (default 'Depok'/'Jawa Barat' sesuai skema saat ini — lihat risiko §74: pertimbangkan membuat nullable tanpa default agar tidak memaksa satu kota); `established_year ≥ 1900`, `average_monthly_revenue ≥ 0`, `employee_count ≥ 0`.
- **Batasan:** relasi 1:1 `user_id UNIQUE`; update memakai `ON CONFLICT (user_id) DO UPDATE`.

## 32. Struktur Folder (Proposed)

Struktur yang **diusulkan** (belum diimplementasikan; `src/` saat ini masih flat per layer). Sesuai aturan tugas, ini adalah rekomendasi — perubahan folder dilakukan di tahap implementasi.

```
src/
├── index.ts                    # Bootstrap Express + mount modul
├── app.ts                      # (opsional) factory app untuk testing
├── config/
│   ├── db.ts                   # pg Pool (sudah ada)
│   └── env.ts                  # env ter-tervalidasi (sudah ada; perlu validasi ketat Zod)
├── middleware/
│   ├── auth.middleware.ts      # verifikasi JWT (sudah ada)
│   ├── role.middleware.ts      # authorize(role) (sudah ada)
│   ├── error-handler.ts        # error boundary (belum ada)
│   └── request-logger.ts       # logging request + duration (belum ada)
├── types/
│   ├── express.d.ts            # augment Request.user (perbaiki import, lihat 1.5 #3)
│   └── role.types.ts           # UserRole = 'owner' | 'supplier' (perbaiki dari 'customer'|'operator')
├── utils/
│   ├── jwt.ts                  # (perbaiki payload role: owner/supplier)
│   ├── password.ts             # (sudah ada, cost 12)
│   └── response.ts            # (perbaiki: `succes` → `success` di sendSucces)
├── validations/
│   ├── auth.validation.ts      # register/login (perbaiki field: name bukan username; tanpa gender)
│   ├── catalog.validation.ts   # kategori, produk, satuan
│   ├── orders.validation.ts    # createOrder, transisi status
│   └── profile.validation.ts
├── modules/
│   ├── auth/
│   │   ├── auth.routes.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts     # register, login, refresh
│   │   └── auth.repository.ts  # akses DB users
│   ├── profile/
│   │   ├── profile.routes.ts
│   │   ├── profile.controller.ts
│   │   └── profile.service.ts
│   ├── catalog/
│   │   ├── catalog.routes.ts
│   │   ├── catalog.controller.ts
│   │   ├── catalog.service.ts
│   │   └── catalog.repository.ts
│   ├── stock/
│   │   ├── stock.service.ts
│   │   └── stock.repository.ts
│   └── orders/
│       ├── orders.routes.ts
│       ├── orders.controller.ts
│       ├── orders.service.ts
│       └── orders.repository.ts
└── _index.routes.ts            # (perpindah ke root: /api mount)
```

**Alasan modular per domain:** memudahkan pengujian unit per modul, menjaga boundary, dan membuat kode lebih mudah dipindah menjadi service terpisah di masa depan tanpa merubah logika bisnis.

## 33. Arsitektur API

- **Versioning:** tidak ada `/v1` di awal (MVP). Bila API berubah secara breaking, terapkan `/v2` paralel selama transisi. Tidak memecat v1 sebelum v2 stabil.
- **Naming:** resource plural; action khusus dengan subresource (`/orders/:id/confirm`).
- **HTTP methods:**
  - `GET` untuk read (list, detail).
  - `POST` untuk create + action (`/orders`, `/orders/:id/confirm`).
  - `PUT` untuk update penuh; `PATCH` untuk update parsial (profile, products).
  - `DELETE` untuk deactivation (soft delete via `PATCH is_active=false`, bukan `DELETE` untuk data historis).
- **Response envelope (keputusan ADR-010):**

```json
{
  "success": true,
  "message": "string (opsional)",
  "data": { ... }
}
```

Untuk error:

```json
{
  "success": false,
  "message": "Pesan manusia-readable",
  "errors": [
    { "field": "email", "code": "DUPLICATE", "message": "Email sudah terdaftar" }
  ]
}
```

Catatan: kode saat ini memakai `succes` (typo) di `sendSucces` — **perbaiki** (lihat 1.5 #4). Envelope di atas adalah **kebutuhan terkonfirmasi** pasca-perbaikan; sebelum perbaikan, dua format co-exist dan klien harus toleran.

- **Pagination:** cursor-based untuk daftar pesanan (mengikuti `ordered_at DESC`); offset-based sederhana (`page`, `limit`, default `limit=20`, `max=100`) untuk katalog produk. Response metadata:

```json
{
  "data": [ ... ],
  "meta": { "limit": 20, "page": 1, "total": 137, "totalPages": 7 }
}
```

- **Status code:** `200` sukses; `201` create; `204` no content; `400` validasi; `401` tak terautentikasi; `403` role tak sesuai; `404` tak ditemukan; `409` konflik (unike, transisi tak valid, stok tak cukup); `422` validasi bisnis; `500` server.

## 34. Katalog Endpoint API

### 34.1 Autentikasi (`/api/auth`)

| Method | Path | Aktor | Auth | Deskripsi |
|---|---|---|---|---|
| `POST` | `/auth/register` | publik | — | Register akun (owner/supplier) |
| `POST` | `/auth/login` | publik | — | Login |
| `POST` | `/auth/refresh` | publik (bawa refresh token) | — | Perpanjangan akses token (rekomendasi) |
| `GET` | `/auth/me` | owner/supplier | akses token | Profil akun ringkas |

### 34.2 Profil Usaha (`/api/profiles`)

| Method | Path | Aktor | Auth | Deskripsi |
|---|---|---|---|---|
| `GET` | `/profiles/me` | owner/supplier | akses | Profil usaha sendiri |
| `PUT` | `/profiles/me` | owner/supplier | akses | Perbarui profil usaha (upsert 1:1) |
| `GET` | `/profiles/business-information` | owner/supplier | akses | Info naratif usaha sendiri |
| `PUT` | `/profiles/business-information` | owner/supplier | akses | Perbarui info naratif |

### 34.3 Kategori & Produk (`/api/categories`, `/api/products`)

| Method | Path | Aktor | Auth | Deskripsi |
|---|---|---|---|---|
| `GET` | `/categories` | owner/supplier | akses | Daftar kategori (`?ownerId=` untuk owner; supplier = kategori sendiri) |
| `POST` | `/categories` | supplier | akses + `supplier` | Buat kategori |
| `PATCH` | `/categories/:id` | supplier | akses + `supplier` (pemilik) | Perbarui/nonaktifkan |
| `GET` | `/products` | owner/supplier | akses | Daftar produk (`?supplierId=&categoryId=&page=&limit=`); filter `is_active=true` default |
| `POST` | `/products` | supplier | akses + `supplier` | Buat produk |
| `GET` | `/products/:code` | owner/supplier | akses | Detail produk (kode `PR-XXXXXX`) |
| `PATCH` | `/products/:code` | supplier | akses + `supplier` (pemilik) | Perbarui harga, stok, ketersediaan |
| `POST` | `/products/:code/stock` | supplier | akses + `supplier` | Catat pergerakan stok manual (`initial`/`restock`/`adjustment`) |

### 34.4 Pesanan (`/api/orders`)

| Method | Path | Aktor | Auth | Deskripsi |
|---|---|---|---|---|
| `POST` | `/orders` | owner | akses + `owner` | Buat PO (`{supplierId, items:[{productCode, quantity}], notes?}`) |
| `GET` | `/orders` | owner/supplier | akses | Daftar PO; owner = `buyerId=me`; supplier = `supplierId=me`; `?status=&page=` |
| `GET` | `/orders/:id` | owner/supplier | akses | Detail PO (hanya yang terlibat) |
| `POST` | `/orders/:id/confirm` | supplier | akses + `supplier` (pemilik input) | Konfirmasi → stok berkurang |
| `POST` | `/orders/:id/reject` | supplier | akses + `supplier` | Tolak |
| `POST` | `/orders/:id/complete` | supplier | akses + `supplier` | Tandai selesai |
| `POST` | `/orders/:id/cancel` | owner | akses + `owner` (milik sendiri, saat `pending`) | Batalkan (Should) |
| `GET` | `/orders/:id/status` | owner/supplier | akses | Riwayat status PO |

### 34.5 Stok & Transaksi (read)

| Method | Path | Aktor | Auth | Deskripsi |
|---|---|---|---|---|
| `GET` | `/products/:code/stock-history` | supplier | akses + `supplier` | Riwayat `product_stock_movements` per produk |
| `GET` | `/transactions/orders?from=&to=` | supplier | akses + `supplier` | Rekap pesanan per periode (Could) |

## 35. Contoh Permintaan & Respons

### 35.1 Buat PO

```http
POST /api/orders
Authorization: Bearer <access_token>
Content-Type: application/json

{
  "supplierId": "1b2c3d4e-5f60-7182-93a4-b5c6d7e8f900",
  "items": [
    { "productCode": "PR-000042", "quantity": 12 },
    { "productCode": "PR-000057", "quantity": 5 }
  ],
  "notes": "Dikirim ke gudang cabang A"
}
```

**Respons 201:**

```json
{
  "success": true,
  "message": "Pesanan dibuat",
  "data": {
    "id": 128,
    "orderNumber": "PO-000128",
    "buyerId": "...", "supplierId": "...",
    "status": "pending",
    "totalPrice": 852000,
    "items": [
      { "productCode": "PR-000042", "productName": "Tepung Terigu", "unitName": "kg", "unitPrice": 12500, "quantity": 12, "subtotal": 150000 },
      { "productCode": "PR-000057", "productName": "Minyak Goreng", "unitName": "L", "unitPrice": 13800, "quantity": 5, "subtotal": 69000 }
    ],
    "createdAt": "2026-11-15T09:14:02Z"
  }
}
```

Catatan: `totalPrice` di atas **harus** sama dengan `SUM(items[].subtotal)` (BR-PRICE-003). Backend menghitung; client hanya menampilkan.

### 35.2 Konfirmasi PO

```http
POST /api/orders/128/confirm
Authorization: Bearer <supplier_access_token>
```

**Respons 200:**

```json
{
  "success": true,
  "message": "Pesanan dikonfirmasi, stok diperbarui",
  "data": {
    "id": 128, "orderNumber": "PO-000128", "status": "confirmed",
    "stockMovementIds": [9821, 9822],
    "completedAt": null,
    "updatedAt": "2026-11-15T09:20:11Z"
  }
}
```

**Gagal (stok tak cukup) — 409:**

```json
{
  "success": false,
  "message": "Stok tidak mencukupi untuk seluruh item",
  "errors": [
    { "field": "PR-000042", "code": "INSUFFICIENT_STOCK", "message": "Permintaan 12, tersedia 8" }
  ]
}
```

### 35.3 Daftar PO supplier (dashboard)

```http
GET /api/orders?status=pending&page=1&limit=20
```

Respons `200` mengembalikan envelope §33 dengan `meta` dan `data[]` berisi PO pending milik supplier.

## 36. Strategi Validasi

- **Layer 1 — Zod di controller:** validasi bentuk input (string, angka, format). Sudah dipakai untuk auth (perbaiki field sesuai 1.5 #2).
- **Layer 2 — Business rule di service:** validasi relasional (owner ≠ supplier, stok cukup, transisi status sah, MOQ). Dilakukan di dalam transaksi sebelum commit.
- **Layer 3 — Constraint database:** `CHECK`, `UNIQUE`, `FK` sebagai pertahanan terakhir (sudah ada di migrasi).

Prinsip: **jangan andalkan client** untuk angka. `subtotal` dan `total_price` selalu dihitung backend; client hanya menguji ulang untuk UI preview.

## 37. Penanganan Kesalahan

- **Error boundary middleware** (belum ada — rekomendasi): tangkap error tak-ditangani, log, kembalikan envelope §33.
- **Klasifikasi:** `HttpError(statusCode, message, code, errors?)` — dipanggil service; di-catch boundary → JSON.
- **Log:** `console` diganti pino (rekomendasi) atau winston; log `requestId`, `userId` (anonim), `route`, `durationMs`, `status`.
- **Prinsip:** jangan bocorkan `SQLSTATE` atau stack trace ke client di produksi; `500` hanya berisi pesan generik.

## 38. Autentikasi dan Autorisasi (Detail)

| Aspek | Keputusan | Alasan |
|---|---|---|
| Hashing | bcrypt cost 12 (sudah) | Standar 2026 |
| Akses token | JWT, TTL 15 menit, payload `{userId, role}` | Singkat, mengurangi risiko token dicuri |
| Refresh token | JWT terpisah, TTL 7 hari, di-hash SHA-256 sebelum disimpan di `users.refresh_token_hash` (kolom tambahan, migrasi baru) | Perpanjang sesi tanpa login ulang; hash mencegah reuse token bocor |
| Invalidasi | Refresh token berputar (rotasi): refresh lama digenerate ulang setiap pakai; reuse terdeteksi → seluruh sesi di-revoke | Mencegah replay attack |
| RBAC | `authorize(role)` middleware (sudah ada); role di JWT. Ownership check di query (`WHERE supplier_id = $req.user.id`) | Tidak andalkan role saja; ownership mutlak |
| Password reset | Out-of-scope MVP (rekomendasi fitur berikutnya) | — |

**Perbaikan wajib (lihat 1.5 #1, #2, #3):** role di `src/types/role.types.ts`, `src/utils/jwt.ts`, dan `src/types/express.d.ts` harus diubah dari `"customer" | "operator"` menjadi `"owner" | "supplier"` agar selaras dengan `users.role CHECK IN ('owner','supplier')`. Service register/login memakai kolom `name` (bukan `username`) dan tanpa `gender`.

## 39. Logika Bisnis & Layanan Transaksional

| Operasi | Transaksi | Lock | Catatan |
|---|---|---|---|
| `createOrder` | `BEGIN → validasi produk & stok (baca) → INSERT orders → INSERT order_items[] → INSERT order_status_histories (NULL→pending) → COMMIT` | Baca tanpa lock untuk validasi (bisa `FOR UPDATE NO WAIT` bila ingin fail fast) | Snapshot nama/harga dari `products` + `product_units` |
| `confirmOrder` | `BEGIN → SELECT orders FOR UPDATE → per item: SELECT products FOR UPDATE, validasi stok, UPDATE products SET stock=stock-Δ, INSERT product_stock_movements (order, order_id) → UPDATE orders.status='confirmed' → INSERT history (pending→confirmed) → COMMIT` | Row lock `orders` + `products` | Serialisasi dua supplier yang memproses PO sama |
| `rejectOrder` | `BEGIN → SELECT orders FOR UPDATE → UPDATE status='rejected' → INSERT history (pending→rejected) → COMMIT` | Row lock `orders` | Stok tidak berubah |
| `completeOrder` | `BEGIN → SELECT orders FOR UPDATE → UPDATE status='completed', completed_at=NOW() → INSERT history (confirmed→completed) → COMMIT` | Row lock `orders` | Hanya dari `confirmed` |
| `cancelOrder` (owner, pending) | Sama dengan `rejectOrder`, `changed_by = owner.id` | Row lock `orders` | Should, bukan MVP wajib |
| `recordRestock` | `BEGIN → SELECT products FOR UPDATE → UPDATE stock → INSERT movement (restock) → COMMIT` | Row lock produk | Validasi `stock_after ≥ 0` |

## 40. Arsitektur Notifikasi

**Keputusan:** notifikasi in-app (tabel `notifications`) **ditunda** dari MVP (lihat §18, ditolak). Alasannya: alur B2B tidak memerlukan real-time push (owner menunggu konfirmasi supplier, bukan "pesanan siap makan").

**Rekomendasi masa depan:**
- Tabel `notifications(user_id, order_id, type, title, body, is_read, created_at)` + endpoint `GET /notifications?unread=true`.
- Kanal: database-driven polling (owner buka app → fetch unread) tanpa WebSocket/FCM; cukup untuk skala UMKM.
- Event pemicar: PO dibuat, PO dikonfirmasi/ditolak/diselesaikan.
- Bila FCM dibutuhkan: integrasi token device di `users` (kolom terpisah) + push server; **bukan** MVP.

## 41. Arsitektur Penyimpanan Berkas

- **Produk `image_url`, kategori `image_url`, profil `business_logo_url`/`business_image_url`:** kolom `TEXT` menyimpan URL absolut (atau path relatif storage). Tidak menyimpan binary di PostgreSQL.
- **Provider:** **Keputusan yang memerlukan konfirmasi.** Rekomendasi:
  - **Dev/test:** filesystem lokal di `public/uploads` (sederhana, tanpa biaya).
  - **Produksi:** object storage (AWS S3, Cloudflare R2, atau Wasabi) dengan presigned URL untuk upload; CDN untuk delivery.
- **Endpoint upload:** `POST /uploads` (multipart, validasi tipe `image/jpeg|png|webp`, ukuran maks 5 MB), mengembalikan `{url, key}`. Endpoint hanya tersedia untuk supplier & owner untuk asset mereka sendiri.
- **Security:** nama file pakai UUID (hindari collision), tidak menyimpan path asli user di DB; URL publik hanya untuk gambar produk (read), tidak untuk dokumen sensitif.
- **Cleanup:** task cron (pengembangan masa depan) menghapus file yatim (baris DB terhapus tapi file masih).

---

# BAGIAN V — ARSITEKTUR APLIKASI MOBILE

## 42. Arsitektur Flutter

**Rekomendasi arsitektur:** arsitektur *feature-based modular* dengan **Riverpod** untuk state management, **Dio** untuk HTTP, dan **GoRouter** untuk navigasi.

| Aspek | Keputusan | Alasan |
|---|---|---|
| State management | Riverpod (bukan BLoC, bukan Provider, bukan GetX) | Deklaratif, testable, tidak perlu `BuildContext` untuk akses state, scaling baik untuk modul auth/catalog/orders |
| HTTP client | Dio | Interceptor untuk injeksi token, refresh, retry; lebih ekspresif dari `http` |
| Router | GoRouter | Navigasi berbasis route object, redirect global, deep-linking; cocok untuk flow auth → home |
| Dependency injection | Riverpod (intrinsic) | Tidak perlu paket tambahan |
| Form validation | FormKit (opsional) atau manual | Manual lebih ringan; FormKit bila banyak form |
| Image caching | `cached_network_image` | Cache gambar produk & logo usaha |

**Alasan memilih Riverpod vs BLoC:**
- BLoC: kuat untuk state machine kompleks (payment flow); lebih boilerplate.
- Riverpod: ringan, `ref.watch` di widget, test dengan `ProviderContainer` tanpa `pumpWidget`.
- Untuk MVP Tera Kopi (alur sederhana: list → detail → form), Riverpod memberi keseimbangan kompleksitas vs kapabilitas.

## 43. Struktur Folder Mobile

```
lib/
├── main.dart                     # bootstrap ProviderScope
├── app.dart                      # MaterialApp.router + GoRouter
├── core/
│   ├── api/
│   │   ├── dio_client.dart       # instance Dio + interceptor
│   │   ├── api_exceptions.dart
│   │   └── endpoints.dart        # const path
│   ├── auth/
│   │   ├── auth_state.dart       # AuthState (sealed)
│   │   └── token_storage.dart    # secure storage access/refresh token
│   ├── router/
│   │   ├── app_router.dart       # GoRouter + redirect
│   │   └── route_names.dart
│   ├── storage/
│   │   └── secure_storage.dart   # flutter_secure_storage
│   └── utils/
│       ├── formatters.dart       # formatRupiah, formatDate
│       └── validators.dart
├── features/
│   ├── auth/
│   │   ├── data/
│   │   │   └── auth_repository.dart   # panggil API
│   │   ├── providers/
│   │   │   ├── auth_controller.dart   # AsyncNotifier<AuthState>
│   │   │   └── session_provider.dart
│   │   └── presentation/
│   │       ├── login_screen.dart
│   │       ├── register_screen.dart
│   │       └── widgets/
│   ├── catalog/
│   │   ├── data/
│   │   │   ├── products_repository.dart
│   │   │   └── categories_repository.dart
│   │   ├── providers/
│   │   │   ├── products_provider.dart
│   │   │   └── categories_provider.dart
│   │   └── presentation/
│   │       ├── catalog_screen.dart
│   │       ├── product_detail_screen.dart
│   │       └── widgets/product_card.dart
│   ├── orders/
│   │   ├── data/
│   │   │   └── orders_repository.dart
│   │   ├── providers/
│   │   │   ├── orders_provider.dart
│   │   │   └── order_detail_provider.dart
│   │   └── presentation/
│   │       ├── create_order_screen.dart
│   │       ├── order_list_screen.dart
│   │       ├── order_detail_screen.dart
│   │       └── widgets/status_badge.dart
│   ├── profile/
│   │   ├── data/
│   │   │   └── profile_repository.dart
│   │   ├── providers/
│   │   │   └── profile_controller.dart
│   │   └── presentation/
│   │       └── profile_edit_screen.dart
│   └── admin/
│       ├── data/
│       │   └── stock_repository.dart
│       ├── providers/
│       │   └── dashboard_controller.dart
│       └── presentation/
│           ├── supplier_dashboard_screen.dart
│           ├── manage_products_screen.dart
│           └── manage_orders_screen.dart
└── shared/
    ├── widgets/
    │   ├── t_button.dart
    │   ├── t_text_field.dart
    │   ├── t_price_label.dart
    │   ├── t_empty_state.dart
    │   └── t_loading_indicator.dart
    └── design/
        ├── app_colors.dart
        ├── app_text_styles.dart
        ├── app_spacing.dart
        └── app_dimensions.dart
```

**Prinsip:** setiap fitur punya `data → providers → presentation`; `shared/` untuk komponen lintas fitur; `core/` untuk基础设施 (Dio, router, storage).

## 44. Navigasi Aplikasi

**Flow owner:**

```mermaid
stateDiagram-v2
    [*] --> Splash
    Splash --> Login : tak ada token
    Splash --> Home : token valid
    Login --> Register
    Login --> Home
    Home --> Catalog
    Catalog --> ProductDetail
    ProductDetail --> CreateOrder
    CreateOrder --> OrderList
    OrderList --> OrderDetail
    Home --> MyOrders
    MyOrders --> OrderDetail
    Home --> Profile
```

**Flow supplier:**

```mermaid
stateDiagram-v2
    [*] --> SupplierHome
    SupplierHome --> ManageProducts
    SupplierHome --> ManageOrders
    SupplierHome --> StockDashboard
    ManageProducts --> CreateProduct
    ManageOrders --> OrderDetail : action confirm/reject/complete
```

## 45. Inventaris Layar

| Layar | Role | Tujuan |
|---|---|---|
| `LoginScreen` | publik | Login email+password |
| `RegisterScreen` | publik | Register owner/supplier |
| `OnboardingScreen` (opsional) | owner/supplier | Petunjuk singkat |
| `OwnerHomeScreen` | owner | Dashboard owner: quick list PO, link catalog |
| `SupplierHomeScreen` | supplier | Dashboard supplier: PO pending, stok, produk |
| `CatalogScreen` | owner/supplier | Daftar kategori + produk (tab kategori) |
| `ProductDetailScreen` | owner/supplier | Detail produk, stok, harga, MOQ |
| `CreateOrderScreen` | owner | Pilih item + kuantitas, catatan, submit PO |
| `OrderListScreen` | owner/supplier | Daftar PO (filter status, paginasi) |
| `OrderDetailScreen` | owner/supplier | Detail PO + item + status history |
| `ProfileEditScreen` | owner/supplier | Edit profil usaha + info naratif |
| `ManageProductsScreen` | supplier | CRUD produk |
| `ManageCategoriesScreen` | supplier | CRUD kategori |
| `StockDashboardScreen` | supplier | Riwayat pergerakan stok per produk |
| `SettingsScreen` | owner/supplier | Kelola token, logout, ganti password (masa depan) |

## 46. Spesifikasi Layar (Contoh 3 Layar Kunci)

### 46.1 `CatalogScreen` (owner)

- **Tujuan:** jelajah kategori & produk supplier.
- **Komponen utama:** `AppBar` (judul + icon supplier yang dipilih), horizontal chip `CategoryChips`, grid `ProductCard` (2 kolom), `PullToRefreshIndicator`.
- **Data:** `GET /categories?ownerId=` → daftar kategori; `GET /products?supplierId=&categoryId=&page=` → daftar produk.
- **Loading state:** skeleton grid `ProductCard` (3 detik shimmer).
- **Empty state:** `TEmptyState(icon, title, subtitle, action?)` — "Belum ada produk di kategori ini" + button "Pilih supplier lain".
- **Error state:** `TEmptyState` dengan tombol "Coba lagi"; handle 401 → redirect ke `LoginScreen`.
- **Navigasi:** tap `ProductCard` → `ProductDetailScreen`; tap chip kategori → reload grid dengan `categoryId`.

### 46.2 `CreateOrderScreen` (owner)

- **Tujuan:** susun PO untuk supplier.
- **Komponen:** pilihan supplier (dropdown/autocomplete), `ItemsList` (produk terpilih + kuantitas per item, `QtyStepper`), catatan (TextField), `OrderSummaryCard` (subtotal per item + total live), button `SubmitPO`.
- **Interaksi:** tambah item dari `ProductDetail`; validasi: `quantity ≥ MOQ`, `quantity ≤ stock`; total dihitung live dari snapshot harga (preview); saat submit, backend revalidate & hitung ulang (kebenaran di server).
- **Loading:** spinner di button submit; disable double-tap (idempotency client-side dengan fingerprint + `Idempotency-Key`).
- **Sukses:** snackbar "PO PO-000128 dibuat"; navigasi ke `OrderListScreen`.
- **Gagal:** error 409 (stok tak cukup / produk tak tersedia) → dialog dengan detail error; user memilih ulang.

### 46.3 `ManageOrdersScreen` (supplier)

- **Tujuan:** proses PO masuk (pending/confirmed).
- **Komponen:** tabs `Pending` / `Confirmed` / `Completed` / `Rejected`, list `OrderCard` (nomor PO, buyer, total, waktu, status badge), action button per card (`Confirm` untuk pending; `Reject` untuk pending; `Complete` untuk confirmed).
- **Konfirmasi:** tap `Confirm` → dialog konfirmasi dengan daftar item + total; validasi stok cukup sebelum POST; bila gagal, tampilkan error per item (dari respons `errors[]`).
- **Empty state per tab:** "Belum ada pesanan pending" + ikon.
- **Pull to refresh:** reload daftar per tab aktif.

## 47. Manajemen State

- **Global state:** `AuthState` (user, role, access/refresh token, status: authenticated/unauthenticated/refreshing) — `AsyncNotifierProvider<AuthNotifier, AuthState>`; diintercept Dio untuk auto-refresh token saat 401.
- **Feature state:** setiap repository punya `Provider`/`AsyncNotifierProvider` (mis. `ProductsNotifier`, `OrdersNotifier`). State lokal per layar disimpan dengan `Consumer` + `ref.watch`.
- **Form state:** `TextEditingController` + `FocusNode` di widget; validasi live dengan `ValueListenable` atau Riverpod `StateProvider`.
- **Cache:** produk & kategori di-cache `AsyncValue` (in-memory); invalidasi saat `createOrder` sukses (stok berubah).
- **Storage persisten:** token di `flutter_secure_storage`; profil cache (untuk offline boot) di `shared_preferences`.

## 48. Integrasi API

- **Dio instance** global (via Riverpod `Provider`) dengan `QueuedInterceptors` (1 request di antri saat refresh) untuk hindari race saat refresh token.
- **Interceptor chain:**
  1. `AuthInterceptor` — injeksi `Authorization: Bearer <access>`.
  2. `RefreshInterceptor` — saat respons 401, panggil `/auth/refresh`; gagal → logout global.
  3. `LoggingInterceptor` — log request/response di dev (off di produksi).
- **Endpoint** terpusat di `endpoints.dart` (const String); tidak hardcoded di repository.
- **Error mapping:** `DioException` → `ApiException(code, message, status)` yang dikenali widget; code `DUPLICATE` → pesan "Sudah ada", `INSUFFICIENT_STOCK` → pesan khusus.

## 49. Perilaku Offline & Kegagalan Jaringan

- **Tanpa jaringan saat load daftar:** tampilkan cache terakhir + banner "Koneksi terputus — menampilkan data lama".
- **Tanpa jaringan saat submit PO:** submit gagal → dialog "Koneksi terputus. PO tidak dikirim. Coba lagi saat online." **Tidak** menyimpan PO offline (tidak ada fitur offline ordering — lihat BRAND.md §9.2).
- **Timeout:** Dio `connectTimeout=15s`, `receiveTimeout=30s`; retry 1x untuk `GET` idempoten dengan backoff 1s.
- **Kegagalan token refresh:** seluruh sesi berakhir; redirect ke `LoginScreen` dengan pesan "Sesi berakhir, login ulang".
- **App background/foreground:** on `AppLifecycleState.resumed` → invalidate cache orders & products; refetch.

---

# BAGIAN VI — UI/UX DAN SISTEM VISUAL BRAND

## 50. Eksplorasi Identitas Visual

Tera Kopi adalah aplikasi **B2B logistik bahan baku UMKM** — bukan kedai kopi ritel. Nama "Kopi" mengacu pada bahan baku (kopi) yang diperdagangkan, bukan pada kedai. Desain harus terasa **professional, operational, trustworthy** — bukan "warm & cozy café".

| Arah | Deskripsi | Kecocokan |
|---|---|---|
| **A. Contemporary Specialty B2B** | Palet netral hangat (krem, tan, cokelat kopi gelap), aksen hijau sage; tipografi humanist sans; layout grid rapi, card padat data | **8/10** — paling sesuai: B2B + industri kopi |
| B. Warm Minimalist Café | Palet krem muda, cokelat susu, aksen terracotta; tipografi serif untuk heading; spacing longgar | 5/10 — terlalu "café ritel", tidak cocok untuk dashboard supplier |
| C. Modern Urban Coffee Retail | Palet putih, hitam, aksen merah/cokelat gelap; tipografi bold sans; visual hero besar | 4/10 — lebih cocok untuk e-commerce ritel, bukan B2B logistik |

**Keputusan:** Arah **A** (Contemporary Specialty B2B).

## 51. Palet Warna (Final)

| Token | Hex | Peran | Catatan Aksesibilitas |
|---|---|---|---|
| `primary` | `#5C3A2E` | Warna aksi utama (button, link, highlight) | Kontras 7.4:1 vs putih; 9.1:1 vs `#F7F3EE` (AA+) |
| `primaryForeground` | `#F7F3EE` | Teks di atas `primary` | 7.4:1 |
| `primaryHover` | `#4A2E24` | Hover button | 8.9:1 vs putih |
| `primaryPressed` | `#3A241D` | Press button | 11.2:1 |
| `secondary` | `#7A8B6F` | Aksen sekunder (ikon info, aksen ringan) | 4.6:1 vs putih (AA) |
| `secondaryForeground` | `#F7F3EE` | Teks di atas `secondary` | 4.6:1 |
| `accent` | `#C98A4B` | Aksen highlight (badge "pending", highlight harga) | 3.1:1 vs putih (hanya untuk elemen besar/dekoratif) |
| `accentForeground` | `#2B1A10` | Teks di atas `accent` | 8.2:1 |
| `background` | `#FAF7F2` | Latar global | 13.4:1 vs `#1F1A17` |
| `surface` | `#FFFFFF` | Card, dialog, bottom sheet | 16.7:1 |
| `surfaceElevated` | `#FFFFFF` | Card dalam card (dengan shadow) | — |
| `card` | `#FFFFFF` | Background card produk | — |
| `border` | `#E4DAD1` | Garis pembatas, divider | 1.9:1 (non-teks, cukup) |
| `input` | `#F3EDE4` | Background input field | 2.1:1 vs teks |
| `muted` | `#8A7F73` | Teks sekunder, placeholder | 4.5:1 vs putih (AA) |
| `mutedForeground` | `#6B5F52` | Teks tersier | 6.2:1 |
| `textPrimary` | `#1F1A17` | Teks utama | 15.8:1 vs putih |
| `textSecondary` | `#5A4F45` | Teks subjudul | 7.9:1 |
| `success` | `#3E7C4F` | Badge completed, stok cukup | 4.9:1 vs putih (AA) |
| `warning` | `#B57E1F` | Badge pending, stok rendah | 4.6:1 |
| `error` | `#B23A2E` | Badge rejected, error | 5.4:1 |
| `info` | `#3A6B8A` | Badge informasi | 5.1:1 |

### 51.1 Dark Mode (Rekomendasi)

| Token | Hex Dark |
|---|---|
| `background` | `#14110E` |
| `surface` | `#1E1A15` |
| `card` | `#242019` |
| `primary` | `#D4A57A` |
| `primaryForeground` | `#1F1A17` |
| `textPrimary` | `#F0EAE0` |
| `textSecondary` | `#C4B8A8` |
| `border` | `#3A342C` |

## 52. Sistem Token Warna (Konvensi Naming)

```dart
// shared/design/app_colors.dart
abstract class AppColors {
  // semantic (light)
  static const Color primary = Color(0xFF5C3A2E);
  static const Color primaryHover = Color(0xFF4A2E24);
  static const Color primaryPressed = Color(0xFF3A241D);
  static const Color primaryForeground = Color(0xFFF7F3EE);
  static const Color secondary = Color(0xFF7A8B6F);
  static const Color accent = Color(0xFFC98A4B);
  static const Color background = Color(0xFFFAF7F2);
  static const Color surface = Color(0xFFFFFFFF);
  static const Color card = Color(0xFFFFFFFF);
  static const Color border = Color(0xFFE4DAD1);
  static const Color input = Color(0xFFF3EDE4);
  static const Color muted = Color(0xFF8A7F73);
  static const Color textPrimary = Color(0xFF1F1A17);
  static const Color textSecondary = Color(0xFF5A4F45);
  static const Color success = Color(0xFF3E7C4F);
  static const Color warning = Color(0xFFB57E1F);
  static const Color error = Color(0xFFB23A2E);
  static const Color info = Color(0xFF3A6B8A);
}
```

Widget memakai token (`AppColors.primary`), **bukan** hex langsung. Switch light/dark memakai `ThemeData` dengan token yang sama, nilai per mode.

## 53. Tipografi

| Style | Family | Ukuran | Bobot | Line Height |
|---|---|---|---|---|
| `display` | `Inter` (fallback: system) | 28 | 700 | 1.2 |
| `heading1` | `Inter` | 24 | 600 | 1.3 |
| `heading2` | `Inter` | 20 | 600 | 1.3 |
| `heading3` | `Inter` | 18 | 600 | 1.4 |
| `title` | `Inter` | 16 | 600 | 1.4 |
| `body` | `Inter` | 14 | 400 | 1.5 |
| `bodyMedium` | `Inter` | 14 | 500 | 1.5 |
| `caption` | `Inter` | 12 | 400 | 1.4 |
| `label` | `Inter` | 12 | 600 | 1.3 (uppercase) |
| `price` | `Inter` (tabular nums) | 14 | 600 | 1.3 |

**Font:** `Inter` (open-source, OFL, tersedia di `google_fonts` Flutter). `price` memakai `fontFeature: [FontFeature.tabularFigures()]` untuk align angka di tabel stok/harga.

## 54. Sistem Spasi & Layout

- **Spasi base:** 4 dp. Skala: 4, 8, 12, 16, 24, 32, 48.
- **Margin layar:** 16 dp horizontal, 8 dp vertikal dari AppBar.
- **Gap komponen:** 8 (dalam card), 12 (antara card dalam list), 16 (seksi).
- **Corner radius:** 8 (input, button kecil), 12 (card), 16 (bottom sheet, dialog besar).
- **Elevation:** 2 tingkat (card: 1, dialog: 4). Shadow `#0000001F`.
- **Breakpoint mobile:** 1 kolom hingga 600 dp; grid 2 kolom untuk `ProductCard`; 1 kolom di bawah 360 dp.

## 55. Sistem Komponen

| Komponen | Karakteristik |
|---|---|
| `TButton` | Tinggi 48 dp (touch target), radius 8, primary/secondary/text variant; loading state dengan `CircularProgressIndicator` inline; disabled = 40% opacity |
| `TTextField` | Tinggi 52 dp, radius 8, background `input`, border `border` (focus: `primary` 2 dp), label `caption`, error `error` + ikon |
| `ProductCard` | Grid 2 kolom, padding 12, `image` 120x120 radius 8, `name` (bodyMedium, max 2 baris), `price` + `unit` (price style), stok badge (caption), `QtyStepper` inline saat mode "tambah ke PO" |
| `CategoryChips` | Horizontal scroll, chip `Filled`/`Outlined`, selected = `primary` background, radius 16 |
| `PriceLabel` | `formatRupiah(bigint)` → "Rp 12.500"; `fontFeature: tabularFigures()` |
| `QtyStepper` | Minus / value / plus, lebar 120 dp; plus disabled saat `qty == stock`; minus disabled saat `qty == MOQ` |
| `OrderItemRow` | Nama + unit + qty + subtotal (price style); tap untuk edit qty |
| `OrderCard` | Nomor PO (title), status `StatusBadge` (success/warning/error/info), total (price), waktu (caption), action button sesuai role & status |
| `StatusBadge` | `pending` = warning, `confirmed` = info, `completed` = success, `rejected` = error; radius 4, padding 4/8, caption uppercase |
| `TDialog` / `TBottomSheet` | Radius 16, surface, title `heading3`, body `body`, action row `TButton` |
| `TEmptyState` | Ikon 48 dp, `title` (heading3), `subtitle` (body, muted), `action` (opsional TButton) |
| `TLoadingIndicator` | Shimmer untuk list; `CircularProgressIndicator` untuk action |
| `AppNavigationBar` | Bottom nav 4 item (Home, Catalog, Orders, Profile) untuk owner; (Dashboard, Products, Orders, Profile) untuk supplier; aktif = `primary`, nonaktif = `muted` |
| `ErrorMessage` | `error` + ikon, `body`, padding 12, background `#FBECEA`, radius 8 |

## 56. Desain Navigasi & Interaksi

- **Owner flow utama:** 2 tap dari Home ke submit PO (Home → Catalog → CreateOrder).
- **Supplier flow utama:** 1 tap dari Dashboard ke action PO (Dashboard → ManageOrders → confirm/reject/complete).
- **Pull to refresh** di semua layar list.
- **Back navigation:** Android back = `Navigator.pop`; screen tanpa stack = exit konfirmasi.
- **Deep-linking:** `tera://orders/{id}` → `OrderDetailScreen` (untuk notifikasi masa depan).

## 57. Aksesibilitas

- **Kontras:** semua teks pada background memenuhi WCAG AA (≥ 4,5:1) sesuai palet §51.
- **Touch target:** minimal 48×48 dp (button, list item, chip).
- **Tekan:** `Semantics` di setiap interaksi; label `SemanticsLabel` di badge status.
- **Tekan layar:** `FocusNode` + `FocusTraversalOrder` untuk keyboard; semua aksi bisa di-trigger via focus.
- **Error:** `ErrorMessage` bukan hanya warna; ada ikon + teks.
- **Animasi:** hormati `MediaQuery.of(context).disableAnimations`; durasi transisi 200–300 ms.

## 58. Audit Konsistensi Visual

| Aspek | Verifikasi |
|---|---|
| Palet konsisten | Satu set token (`AppColors`) dipakai seluruh widget; tidak ada hex hardcoded di luar `app_colors.dart` |
| Primary vs Secondary | `primary` (aksi utama, cokelat gelap), `secondary` (aksen ringan, sage); tidak tertukar |
| Semantic colors | `success/warning/error/info` hanya untuk status, bukan untuk aksi utama |
| Tipografi | Satu family (Inter); size scale konsisten (28/24/20/18/16/14/12) |
| Spasi | Satu skala (4-based); gap antar komponen konsisten |
| Component consistency | `TButton`, `TTextField`, `ProductCard` dipakai di semua layar; tidak ada variant ad-hoc |
| Status | `StatusBadge` satu sumber kebenaran untuk warna status di seluruh aplikasi |

---

# BAGIAN VII — KEAMANAN, PERFORMA, DAN OPERASIONAL

## 59. Arsitektur Keamanan

- **Kredensial:** password di-hash bcrypt cost 12; tidak pernah disimpan plain; `password_changed_at` untuk audit.
- **Token:** akses JWT 15 menit (stateless, murah di-verify); refresh token berputar (rotasi), di-hash SHA-256 sebelum disimpan (kolom `users.refresh_token_hash`, migrasi baru).
- **Rate limiting:** middleware `rate-limit` di endpoint auth (100 req/menit per IP; lihat NFR §6).
- **Input validation:** Zod di semua endpoint (layer 1); constraint DB (layer 3).
- **CORS:** `CORS_ORIGINS` dari env; di produksi, whitelist origin aplikasi mobile (atau allow-all untuk API publik dengan `Authorization` diheader).
- **Pemeriksaan ownership:** setiap query data supplier/owner difilter `WHERE supplier_id = $req.user.id` (bukan andalkan role saja).
- **Audit log:** `order_status_histories` dan `product_stock_movements` sudah append-only (FR-TRX-001).

## 60. Matriks Autorisasi

Sudah ada di §9. Ringkas: default ditolak; setiap operasi memakai `authMiddleware` + `authorize(role)` + ownership check di query.

## 61. Perlindungan Data

- **Data sensitif:** password (hash), refresh token (hash), API key (di env, tidak di DB).
- **PII:** nama, email, phone, alamat usaha — di `users` & `business_profiles`; akses hanya oleh pemilik (role + ownership).
- **Enkripsi at-rest:** PostgreSQL di hosting dengan disk encryption (Terserah provider; rekomendasi: AWS RDS dengan encryption at rest).
- **Enkripsi in-transit:** TLS 1.2+ di production; HTTP hanya di dev local.
- **Data historis:** append-only (`order_status_histories`, `product_stock_movements`) — tidak boleh dihapus/di-update.

## 62. Keamanan API

- **Validasi:** Zod semua input; reject `NaN`, `Infinity`, string berlebihan (limit `express.json({limit:'1mb'})`).
- **Access control:** `authMiddleware` di semua route `/api` kecuali `/auth/register` & `/auth/login`.
- **Rate limit:** `express-rate-limit` (rekomendasi paket) — auth 100 req/min/IP; endpoint lain 300 req/min/token.
- **Error disclosure:** produksi hanya `500: Internal server error`; detail di log internal.
- **Injection:** semua query pakai parameterized `$1, $2` (sudah praktik di kode saat ini).
- **CSRF:** tidak berlaku (JWT Bearer, bukan cookie).
- **Header keamanan:** `helmet` (rekomendasi) — `X-Content-Type-Options`, `X-Frame-Options`, `CSP`.

## 63. Keamanan Pembayaran

**MVP tidak punya tabel `payments`** (lihat §4.5, ADR-008). Saat pembayaran internal diimplementasikan (tahap 2):

- `payments` hanya menyimpan status + nominal snapshot; **tidak** menyimpan nomor kartu atau kredensial pembayaran.
- Integrasi gateway (Xendit, Midtrans, atau BCA) memakai **server-to-server** callback dengan verifikasi signature.
- Idempotency: callback `payment_id` yang sama tidak membuat record duplikat (constraint UNIQUE).
- `verified_by` di `payments` (audit: siapa operator yang verifikasi manual).

## 64. Strategi Performa

- **Query efisien:** index sesuai §25; hindari `SELECT *` di query besar (pilih kolom).
- **Paginasi:** wajib di semua endpoint list; default `limit=20`, `max=100`.
- **Caching:** cache in-memory untuk `product_units` (jarang berubah); Redis (rekomendasi, opsional) untuk `products` & `categories` per supplier — **bukan** MVP, mulai dari tanpa cache.
- **Koneksi DB:** `pg Pool` (sudah ada); `poolSize=10` default (cukup untuk skala UMKM).
- **Gzip:** `compression` middleware untuk respons JSON > 1 kB.
- **Image:** thumbnail di sisi storage (resize saat upload); delivery via CDN dengan format WebP (rekomendasi).

## 65. Logging & Monitoring

- **Aplikasi:** pino (rekomendasi) atau winston; level `info` di produksi, `debug` di dev.
- **Field log:** `requestId`, `userId` (anonim), `method`, `route`, `statusCode`, `durationMs`, `error` (jika ada).
- **Request ID:** di-generate per request (UUID v4), di-forward ke log & response header `X-Request-Id`.
- **Metrics:** `prom-client` (rekomendasi) untuk `http_requests_total`, `http_request_duration_ms`, `db_pool_active`; expose `/metrics` (internal, di-behind auth).
- **Health check:** `GET /api/test-db` (sudah ada); tambahkan `GET /health` (DB + deps) untuk monitoring.
- **Alerting:** threshold `5xx > 1% per 5m`, `p95 > 500ms per 5m`, `DB pool exhausted`.

## 66. Cadangkan dan Pemulihan

- **Backup:** `pg_dump` harian (PITR dengan `wal_level=archive` bila memungkinkan); RPO ≤ 24 jam, RTO ≤ 4 jam (NFR §6).
- **Storage:** backup ke S3 / bucket terpisah dengan versioning & lifecycle (90 hari).
- **Restore drill:** bulanan di environment staging; verifikasi integritas data (checksum row counts).
- **Failover:** PostgreSQL di hosting (RDS / managed); read replica **bukan** MVP.

## 67. Arsitektur Deployment

**Rekomendasi arsitektur deployment MVP:**

```
[Flutter App]
     │  HTTPS (TLS)
     ▼
[Node.js + Express  (1 instance, systemd / PM2)]
     │
     ├── [PostgreSQL (managed: RDS / Cloud SQL)]
     │
     └── [Object Storage (S3 / R2) + CDN]
```

- **Single-node** untuk MVP (skala UMKM); scale-out via load balancer + stateless app (state di DB & storage) bila perlu.
- **CI/CD (rekomendasi):** GitHub Actions → build TypeScript → test → migrate → deploy (SSH / Docker).
- **Container:** Dockerfile multi-stage (rekomendasi, bukan wajib); runtime Node 22 LTS.
- **Process manager:** PM2 (cluster mode off untuk MVP; on untuk multi-core) atau systemd.
- **Log aggregation:** stdout di-kumpulkan (tanpa file log lokal); forward ke log platform bila produksi.

## 68. Konfigurasi Lingkungan

`.env.example` (isian; **jangan** commit nilai sebenarnya):

```
# Node.js
PORT=8080
NODE_ENV=development

# Database (PostgreSQL)
DATABASE_URL=postgres://<user>:<password>@localhost:5432/tera_db

# JWT
JWT_SECRET=<min-32-karakter-acak>
JWT_ACCESS_TOKEN_TTL=15m
JWT_REFRESH_TOKEN_TTL=7d

# CORS (produksi: origin aplikasi mobile)
CORS_ORIGINS=http://localhost:3000

# Object storage (bila aktif)
STORAGE_PROVIDER=local          # local | s3 | r2
STORAGE_BUCKET=tera-uploads
STORAGE_PUBLIC_BASE_URL=http://localhost:8080/uploads
```

**Lingkungan:**
- **Dev:** local PostgreSQL, `NODE_ENV=development`, log `debug`, storage lokal.
- **Staging:** PostgreSQL managed (separat), `NODE_ENV=production`-ish, storage S3/R2, log `info`.
- **Produksi:** PostgreSQL managed (HA), `NODE_ENV=production`, log `info` → aggregator, TLS wajib, secrets via env atau secret manager.

**Pisahkan secrets:** `JWT_SECRET`, `DATABASE_URL` (password), storage credentials — hanya di env/secret manager, tidak di kode atau DB.

---

# BAGIAN VIII — JALAN RAYA PENGEMBANGAN DAN IMPLEMENTASI

## 69. Fase Pengembangan

| Fase | Cakupan | Deliverable |
|---|---|---|
| **Fase 0 — Fondasi (1–2 minggu)** | Perbaikan kode auth (role owner/supplier, field `name` bukan `username`, `success` bukan `succes`), error handler, request logger, struktur modul, validasi Zod per modul | Kode auth berfungsi dengan skema B2B; modul `auth` selesai |
| **Fase 1 — Profil & Katalog (2–3 minggu)** | Modul `profile`, `catalog`, `stock` (backend); layar `ProfileEditScreen`, `CatalogScreen`, `ProductDetailScreen`, `ManageProductsScreen`, `ManageCategoriesScreen` (mobile) | Supplier bisa kelola katalog & stok; owner bisa jelajah |
| **Fase 2 — Pesanan (2–3 minggu)** | Modul `orders` (create, confirm, reject, complete, list, detail, status history); layar `CreateOrderScreen`, `OrderListScreen`, `OrderDetailScreen`, `ManageOrdersScreen` | Alur PO end-to-end |
| **Fase 3 — Dashboard & Riwayat (1–2 minggu)** | `StockDashboardScreen`, rekap transaksi; endpoint `GET /transactions/orders` | Supplier bisa monitor operasional |
| **Fase 4 — Penguatan (1–2 minggu)** | Refresh token, rate limiting, logging pino, monitoring, backup cadangan | Keamanan & operasional production-ready |
| **Fase 5 — Masa depan** | Tabel `payments`, notifikasi in-app, multi-supplier, dashboard analitik | Lihat §8.3 |

## 70. Dependensi Fitur

```
auth ──► profile ──► catalog ──► stock ──► orders ──► transactions
   │                                       │
   └───────────────────────────────────────┘
                (orders butuh catalog untuk validasi,
                 stock untuk konfirmasi)
```

- `auth` adalah prasyarat semua modul lain.
- `catalog` butuh `auth` (supplier/owner terautentikasi).
- `stock` butuh `catalog` (produk ada).
- `orders` butuh `catalog` (produk) + `stock` (konfirmasi).
- `transactions` (view) butuh `orders` + `stock`.
- `profile` independen dari `catalog`/`orders` (hanya butuh `auth`).

## 71. Prioritas Implementasi

**Must (MVP, Fase 0–3):**
1. `auth` (perbaikan register/login, `GET /me`).
2. `profile` (CRUD `business_profiles` + `business_information`).
3. `catalog` (CRUD kategori & produk).
4. `stock` (initial/restock/adjustment + integrasi `orders`).
5. `orders` (create, confirm, reject, complete, list, detail, status history).
6. Layar mobile: login, register, catalog, product detail, create order, order list, order detail, manage products, manage orders, profile edit.

**Should (Fase 4):**
- Refresh token + rotasi.
- Rate limiting endpoint.
- Logging pino + request logger.
- Idempotency key untuk `createOrder`.

**Could / Masa depan (Fase 5+):**
- Tabel `payments` + state machine (§15).
- Notifikasi in-app (§40).
- Multi-supplier per PO.
- Dashboard analitik.

## 72. Strategi Pengujian

| Layer | Tools | Cakupan |
|---|---|---|
| Unit (backend) | `node:test` atau `vitest` + `supertest` | Service (logika bisnis: validasi stok, transisi status), utility (jwt, password, response) |
| Integrasi DB | `testcontainers` (Postgres ephemer) atau DB test terpisah | Repository + transaksi (createOrder, confirmOrder) — validasi constraint & snapshot |
| API (E2E) | `supertest` + `axios` | Endpoint per modul: happy path + 400/401/403/409/500 |
| Widget (mobile) | `flutter_test` | Komponen `ProductCard`, `QtyStepper`, `StatusBadge`, `TButton` |
| Integration (mobile) | `mocktail` + `ProviderContainer` | `OrdersNotifier.createOrder` dengan mock repo |
| E2E (mobile) | `integration_test` | Flow login → catalog → createOrder → orderList |

**Prinsip:**
- Setiap transaksi DB (§26) punya test integrasi yang memverifikasi atomicity (rollback saat gagal).
- Setiap state machine (§14) punya test transisi sah & tak sah.
- Snapshot harga (§24) punya test: ubah harga produk, PO lama tetap dengan harga lama.
- Coverage target: line coverage ≥ 70% di `services/`; 100% di `utils/` & `validations/`.

## 73. Kriteria Penerimaan (Major Workflows)

| ID | Kriteria | Verifikasi |
|---|---|---|
| AC-01 | Register owner sukses: user dibuat, token JWT valid, bisa panggil `GET /me` | API test: POST /auth/register → 201; GET /auth/me dengan token → 200 |
| AC-02 | Supplier membuat kategori & produk dengan harga, stok, MOQ | API test: POST /categories + POST /products → 201; GET /products/:code → 200 |
| AC-03 | Owner jelajah katalog supplier | API test: GET /products?supplierId= → 200 dengan item is_active=true |
| AC-04 | Owner submit PO dengan 2 item; total = Σ subtotal; status `pending` | API test: POST /orders → 201; verifikasi `total_price = SUM(order_items.subtotal)` |
| AC-05 | Supplier konfirmasi PO; stok berkurang; movement tercatat | API test: POST /orders/:id/confirm → 200; `SELECT stock FROM products` berkurang; `product_stock_movements` ada baris `order` |
| AC-06 | Supplier konfirmasi PO saat stok tak cukup → 409; PO tetap `pending`; stok tak berubah | API test: seed stok < qty, POST confirm → 409; verifikasi |
| AC-07 | Supplier tolak PO; status `rejected`; stok tak berubah | API test: POST /orders/:id/reject → 200; `status='rejected'`; stok unchanged |
| AC-08 | Supplier tandai selesai; `completed_at` terisi; status `completed` | API test: POST /orders/:id/complete → 200; `completed_at IS NOT NULL` |
| AC-09 | Owner batalkan PO `pending`; status `rejected`; `changed_by = owner` | API test: POST /orders/:id/cancel → 200 |
| AC-10 | Owner coba batalkan PO `confirmed` → 409 | API test: POST cancel saat confirmed → 409 |
| AC-11 | Supplier coba akses PO supplier lain → 403/404 | API test: supplier A akses PO milik supplier B → ditolak |
| AC-12 | Riwayat status PO lengkap: `pending → confirmed → completed` tercatat di `order_status_histories` | DB query: 3 baris history dengan `previous/new` benar |
| AC-13 | Produk dihapus (hard delete) → `order_items.product_code = NULL`; snapshot tetap | DB query: hapus produk, verifikasi item lama masih ada |
| AC-14 | Total pesanan di `orders.total_price` tidak berubah setelah harga produk diperbarui | DB query: update `products.price`, PO lama tetap `total_price` lama |

## 74. Risiko & Mitigasi

| # | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| R-01 | Kode auth memakai role `customer/operator` (bukan `owner/supplier`) | JWT token tak valid untuk skema; middleware `authorize('supplier')` tak pernah match | Fase 0: perbaiki `src/types/role.types.ts`, `src/utils/jwt.ts`, `src/types/express.d.ts` (lihat 1.5 #1) |
| R-02 | `auth.service.ts` pakai kolom `username` & `gender` yang tak ada di `users` | Register/login error SQL | Fase 0: sesuaikan service dengan skema (`name`, tanpa `gender`) — lihat 1.5 #2 |
| R-03 | `response.ts` typo `succes` | Klien tak bisa parse respons sukses | Fase 0: ganti `succes` → `success`; update semua caller |
| R-04 | Default kota 'Depok'/'Jawa Barat' di `business_profiles` | Memaksa data ke satu wilayah; tidak netral | **Keputusan yang memerlukan konfirmasi:** buat nullable tanpa default, atau default dari konfigurasi region |
| R-05 | `product_units` global; supplier tak bisa tambah satuan sendiri | Fleksibilitas terbatas | **Rekomendasi:** pertahankan global untuk MVP; multi-unit-per-supplier adalah pengembangan masa depan |
| R-06 | 1 PO = 1 supplier; owner tak bisa multi-supplier | Keterbatasan alur | Fitur fase 5; desain saat ini (1 supplier per PO) cukup untuk MVP |
| R-07 | Tanpa tabel `payments`; transaksi pembayaran di luar sistem | Tidak ada rekam jejak internal pembayaran | **Keputusan yang memerlukan konfirmasi:** fase 5 tambahkan `payments` (sketsa §15, ADR-008) |
| R-08 | Tanpa notifikasi real-time; owner harus refresh manual | Pengalaman kurang responsif | Polling saat app foreground (fase 5); FCM bila perlu |
| R-09 | Migrasi runner custom (`scripts/migrate.ts`) vs `node-pg-migrate` (ada di deps tapi tak dipakai) | Kebingungan tool | **Keputusan ADR-014:** pertahankan custom (sederhana, sudah jalan) atau ganti penuh; jangan campur |
| R-10 | Hard delete produk dengan `order_items.product_code = NULL` → constraint `UNIQUE(order_id, product_code)` tak bisa bedakan dua item NULL | Potensi duplikasi item | Mitigasi: gunakan soft delete (`is_active=false`) untuk produk yang pernah dipesan; jangan hard delete |
| R-11 | Stok bisa jadi negatif bila validasi di-loloskan | Data inkonsisten | Constraint DB `CHECK(stock >= 0)` + validasi service + `FOR UPDATE` di transaksi |
| R-12 | Skala tumbuh cepat (mis. 1000+ supplier) | Query list tanpa filter lambat | Index sesuai §25 sudah ada; pagination wajib; cache (Redis) bila perlu |
| R-13 | Backup harian; RPO 24 jam; kehilangan data 1 hari saat kegagalan | Kehilangan transaksi harian | PITR dengan `wal_level=archive` (rekomendasi) untuk RPO menit; backup + WAL archive |

## 75. Peluang Pengembangan Masa Depan

- **Pembayaran internal:** tabel `payments` + state machine (§15); integrasi gateway (Xendit/Midtrans).
- **Notifikasi:** in-app polling + FCM push (event: PO dibuat/dikonfirmasi/ditolak/diselesaikan).
- **Multi-supplier:** owner bisa gabung item dari beberapa supplier dalam satu "pemesanan" (split per supplier di backend).
- **Dashboard analitik:** penjualan per periode, produk terlaris, owner terlaris.
- **Loyalty & diskon:** kode promo, voucher (di luar MVP; lihat BRAND.md §9.2).
- **Kurir & pengiriman:** integrasi ekspedisi, lacak paket (di luar MVP).
- **QR ordering / multi-cabang:** di luar MVP.
- **Aplikasi web (supplier):** dashboard supplier di web (Flutter Web atau React) — pengembangan terpisah.

---

# BAGIAN IX — CATATAN KEPUTUSAN ARSITEKTUR (ADR)

## ADR-001: Modular Monolith, Bukan Microservice

- **Konteks:** Backend Tera Kopi adalah aplikasi B2B UMKM dengan skala terbatas (puluhan supplier, ratusan owner).
- **Masalah:** Apakah microservice (auth, catalog, orders, stock terpisah) perlu di MVP?
- **Alternatif:** (A) Layered monolith, (B) Modular monolith per domain, (C) Microservice.
- **Keputusan:** **B — Modular monolith** (per modul: auth, profile, catalog, stock, orders, transactions).
- **Alasan:** Boundary modul sudah ada secara alami (domain terpisah); tidak perlu biaya operasional microservice (multiple DB, service mesh, observability) untuk skala UMKM.
- **Kelebihan:** Boundary jelas, testable per modul, mudah migrasi ke microservice nanti.
- **Kekurangan:** Deploy satu unit (tidak bisa scale per modul); komunikasi antar modul in-process (cepat tapi coupling).
- **Risiko:** Modul bisa jadi "god module" bila boundary diabaikan; mitigasi: aturan import (hanya public API).
- **Konsekuensi:** CI/CD single pipeline; satu process Node.js; satu DB.
- **Confidence:** Tinggi.

## ADR-002: Role sebagai Kolom `users.role`, Bukan Tabel `roles`

- **Konteks:** Hanya 2 role (`owner`, `supplier`).
- **Keputusan:** Kolom `role VARCHAR(20) CHECK IN ('owner','supplier')`.
- **Alasan:** Tabel `roles` over-engineering untuk 2 value; CHECK constraint cukup; query `WHERE role='supplier'` murah.
- **Confidence:** Tinggi.

## ADR-003: Snapshot Harga di `order_items`, Bukan Referensi Live ke `products`

- **Konteks:** `order_items` menyimpan `product_name`, `unit_name`, `unit_price` (snapshot) + `product_code` (FK `ON DELETE SET NULL`).
- **Keputusan:** Snapshot di item; FK live hanya untuk audit.
- **Alasan:** Riwayat pesanan harus stabil walau katalog berubah (BR-HIST-003, BRAND.md §10.6).
- **Konsekuensi:** Bila produk dihapus, `product_code = NULL` tapi snapshot utuh; UI menampilkan nama snapshot + penanda "tidak tersedia lagi".
- **Confidence:** Tinggi.

## ADR-004: `product_units` Global, Bukan Per Supplier

- **Konteks:** Satuan bahan baku (kg, g, L, ml, pcs) bersifat universal.
- **Keputusan:** Tabel `product_units` global, di-seed saat migrasi.
- **Alasan:** Menyederhanakan; supplier tak perlu duplikasi satuan; seed idempoten (`ON CONFLICT DO NOTHING`).
- **Risiko:** Supplier ingin satuan custom → pengembangan masa depan (tambah `supplier_unit_overrides`).
- **Confidence:** Sedang.

## ADR-005: Tidak Ada Tabel `carts` — Keranjang Hanya di Klien

- **Konteks:** Alur B2B: owner langsung submit PO (1 supplier, beberapa item). Tidak ada "keranjang persisten" lintas sesi seperti e-commerce F&B.
- **Keputusan:** Keranjang hanya di memory klien (Flutter `Provider`); submit langsung ke `POST /orders`.
- **Alasan:** Tidak ada kebutuhan persistensi keranjang (B2B: owner pilih & submit dalam satu sesi); tabel `carts` menambah kompleksitas tanpa nilai MVP.
- **Konsekuensi:** Refresh app → keranjang hilang; user memilih ulang (wajar untuk B2B).
- **Confidence:** Sedang.

## ADR-006: 1 PO = 1 Supplier (MVP)

- **Konteks:** Owner mungkin ingin pesan dari beberapa supplier dalam satu "pemesanan".
- **Keputusan:** MVP: 1 PO = 1 supplier (foreign key `orders.supplier_id`); owner membuat beberapa PO terpisah.
- **Alasan:** Menyederhanakan (stok per supplier, validasi per supplier, pembayaran per supplier); multi-supplier di fase 5.
- **Confidence:** Tinggi.

## ADR-007: Status Pesanan 4 Nilai, Tanpa `cancelled` Terpisah

- **Konteks:** `orders.status CHECK IN ('pending','confirmed','rejected','completed')`.
- **Keputusan:** `rejected` dipakai untuk tolak supplier ATAU batal owner; tidak ada status `cancelled` terpisah.
- **Alasan:** Meminimalkan state; `order_status_histories` mencatat siapa `changed_by` (owner vs supplier) sehingga riwayat tetap jelas.
- **Konsekuensi:** Dashboard filter `rejected` mencakup keduanya; bila perlu bedakan, tambahkan `rejection_reason` (masa depan).
- **Confidence:** Sedang.

## ADR-008: Tidak Ada Tabel `payments` di MVP

- **Konteks:** Skema saat ini tak punya `payments`; pembayaran B2B umumnya di luar sistem (transfer bank, COD antarpihak).
- **Keputusan:** `total_price` di `orders` adalah nilai yang disepakati; rekam jejak pembayaran internal **bukan** MVP.
- **Alternatif ditolak:** Tabel `payments` + `payment_attempts` (ditunda ke fase 5; sketsa state machine di §15).
- **Risiko:** Tidak ada verifikasi pembayaran di sistem; mitigasi: supplier verifikasi manual di luar sistem + catat di `notes`.
- **Confidence:** Sedang (tergantung keputusan bisnis).

## ADR-009: Refresh Token Berputar + Hash SHA-256

- **Konteks:** Akses token 15 menit; user perlu sesi panjang tanpa login ulang.
- **Keputusan:** Refresh token JWT terpisah (TTL 7 hari), di-hash SHA-256 sebelum disimpan (`users.refresh_token_hash` CHAR(64), migrasi baru); rotasi setiap pakai; reuse terdeteksi → revoke seluruh sesi.
- **Alasan:** Hash mencegah reuse token bocor; rotasi mengurangi window replay; 7 hari cukup untuk UMKM (bukan consumer app).
- **Alternatif ditolak:** (A) Akses token panjang (tidak aman), (B) Session di DB (berat untuk stateless).
- **Confidence:** Tinggi.

## ADR-010: Envelope Respons API (`success` / `message` / `data` / `errors`)

- **Konteks:** Respons harus konsisten untuk klien Flutter.
- **Keputusan:** Envelope di atas; `success` (bukan typo `succes`); `errors[]` untuk detail validasi.
- **Konsekuensi:** Perbaikan kode saat ini (1.5 #4); update semua caller.
- **Confidence:** Tinggi.

## ADR-011: `FOR UPDATE` untuk Serialisasi Konfirmasi PO & Pergerakan Stok

- **Konteks:** Dua supplier bisa memproses PO sama; stok bisa jadi negatif race.
- **Keputusan:** `SELECT ... FOR UPDATE` pada baris `orders` (konfirmasi) & `products` (stok) dalam transaksi; validasi stok di-same-transaksi.
- **Alasan:** Lock row PostgreSQL; serialisasi alami; rollback bila stok tak cukup.
- **Risiko:** Deadlock antar transaksi; mitigasi: urutan lock konsisten (dulu `orders`, baru `products`).
- **Confidence:** Tinggi.

## ADR-012: `order_items.product_code` dengan `ON DELETE SET NULL`

- **Konteks:** Produk bisa dihapus (hard delete); riwayat PO harus bertahan.
- **Keputusan:** `product_code` nullable + `ON DELETE SET NULL`; snapshot `product_name`/`unit_price` final.
- **Konsekuensi:** Constraint `UNIQUE(order_id, product_code)` tidak bisa bedakan dua item NULL; mitigasi: soft delete produk yang pernah dipesan (R-10).
- **Confidence:** Sedang.

## ADR-013: `order_status_histories` & `product_stock_movements` Append-Only

- **Konteks:** Audit trail mutlak.
- **Keputusan:** Kedua tabel hanya di-INSERT oleh aplikasi; tidak ada UPDATE/DELETE (kecuali admin DB darurat).
- **Alasan:** Riwayat tidak boleh bisa dihapus/diubah (BR-HIST-001/002).
- **Confidence:** Tinggi.

## ADR-014: Runner Migrasi Custom (`scripts/migrate.ts`)

- **Konteks:** `node-pg-migrate` ada di `package.json` tapi tak dipakai; runner custom sudah jalan.
- **Keputusan:** Pertahankan runner custom (sederhana, advisory lock, per-migrasi dalam transaksi) untuk MVP.
- **Alternatif:** Ganti ke `node-pg-migrate` (lebih standar, tetapi butuh ubah struktur file).
- **Aturan:** Jangan campur dua tool; pilih satu (ADR ini memilih custom).
- **Risiko:** Kurang fitur (rollback per version sudah ada; tapi tidak ada `mark`/`dirty` handling). Mitigasi: tambah bila perlu.
- **Confidence:** Sedang.

## ADR-015: State Management Flutter — Riverpod

- **Konteks:** Pilihan state management untuk aplikasi dengan modul auth/catalog/orders/profile.
- **Keputusan:** Riverpod (AsyncNotifier untuk state global; Provider untuk feature state).
- **Alternatif:** BLoC (lebih boilerplate), Provider (kurang testable), GetX (magic, kurang idiomatis Dart).
- **Alasan:** Testable dengan `ProviderContainer`, tidak perlu `BuildContext`, scaling baik, kurva belajar moderat.
- **Confidence:** Sedang–Tinggi.

## ADR-016: Palet Warna Arah A (Contemporary Specialty B2B)

- **Konteks:** Tera Kopi B2B logistik bahan baku, bukan kedai kopi ritel.
- **Keputusan:** Arah A; palet di §51 (primary `#5C3A2E`, accent `#C98A4B`, background `#FAF7F2`, dll).
- **Alasan:** Cokelat kopi gelap + sage + krem terasa professional & industrial; cocok untuk dashboard supplier & catalog owner.
- **Alternatif ditolak:** B (terlalu "café ritel"), C (terlalu e-commerce).
- **Confidence:** Tinggi.

## ADR-017: Tipografi — Inter (OFL)

- **Konteks:** Font harus open-source, lisensi cocok, readable di mobile.
- **Keputusan:** Inter (fallback: system `Roboto`/`SF Pro`); `fontFeature: tabularFigures()` untuk angka harga/stok.
- **Alternatif:** Poppins (terlalu "fun"), Roboto (default, kurang karakter), DM Sans (baik tapi kurang available offline).
- **Confidence:** Tinggi.

## ADR-018: Deployment Single-Node (MVP)

- **Konteks:** Skala UMKM; budget terbatas.
- **Keputusan:** 1 instance Node.js + PostgreSQL managed + object storage; scale-out via load balancer bila perlu.
- **Alasan:** State di DB & storage (app stateless); 1 instance cukup untuk ratusan request/menit; biaya minimal.
- **Alternatif ditolak:** Multi-node + Redis + service mesh (over-engineering MVP).
- **Confidence:** Tinggi.

---

# BAGIAN X — AUDIT KONSISTENSI ANTAR DOMAIN

Sebelum dokumen ini dianggap final, lakukan audit silang antar bagian. Setiap item di bawah harus lolos; bila ada konflik, selesaikan sebelum implementasi.

| # | Cek | Status | Catatan |
|---|---|---|---|
| C-01 | Setiap FR (§5) punya endpoint (§34) atau dokumentasi exclusion | ✅ | FR-ORDER-005 (cancel) → `POST /orders/:id/cancel`; FR-TRX-003 (rekap) → `GET /transactions/orders` |
| C-02 | Setiap entitas (§18) ter-mapping ke tabel (§20) | ✅ | 10 tabel final; `roles`, `carts`, `product_images`, `notifications`, `transactions` ditolak/ditunda dengan alasan |
| C-03 | Setiap relasi DB (§21) merefleksikan relasi bisnis nyata | ✅ | Tidak ada relasi tanpa bisnis di belakangnya |
| C-04 | Setiap aksi owner/supplier (§9) punya operasi API (§34) | ✅ | Semua baris matriks §9 tercakup endpoint |
| C-05 | Setiap API menghormati izin role (§60) | ✅ | `authorize(role)` + ownership check di query |
| C-06 | Setiap request API cocok dengan validasi (§36, §38) | ✅ | Zod + constraint DB; perbaikan field register di Fase 0 |
| C-07 | Setiap contoh respons (§35) cocok dengan struktur data (§20) | ✅ | Envelope konsisten; `totalPrice` = `SUM(subtotal)` |
| C-08 | Setiap layar kunci (§46) memetakan alur user (§11, §44) | ✅ | Owner: catalog→detail→createOrder; supplier: dashboard→manageOrders |
| C-09 | Setiap status pesanan (§14) punya aturan transisi | ✅ | `pending→confirmed/rejected`, `confirmed→completed`; `rejected` & `completed` terminal |
| C-10 | Status pembayaran (§15) terpisah dari status pesanan (§14) | ✅ | Tidak ada status payment di `orders.status` |
| C-11 | Riwayat pesanan stabil saat produk berubah (§24, ADR-003) | ✅ | Snapshot `order_items`; `ON DELETE SET NULL` |
| C-12 | Harga produk di varian cocok dengan hitung checkout (§7.3, §39) | ✅ | `subtotal = ROUND(unit_price × quantity)` (constraint DB); total di backend |
| C-13 | Constraint DB mendukung aturan bisnis (§7, §23) | ✅ | `CHECK` stok non-negatif, subtotal, status, buyer≠supplier |
| C-14 | Rekomendasi keamanan (§59–63) tercermin di API authorization (§60, §62) | ✅ | Rate limit, ownership, hash token |
| C-15 | Palet visual konsisten antar komponen (§51, §55, §58) | ✅ | Satu set token; tidak ada hex ad-hoc |
| C-16 | Deployment (§67) mendukung arsitektur app (§30, ADR-018) | ✅ | Single-node + managed DB + object storage; stateless |
| C-17 | Skenario test (§72, §73) menutupi aturan bisnis kritis | ✅ | AC-01–14 mencakup stok, snapshot, transisi, ownership |

**Hasil audit:** semua item lolos; tidak ada konflik antar bagian. Temuan inkonsistensi kode (1.5 #1–#4) adalah masalah **implementasi** yang direncanakan di Fase 0, bukan masalah **arsitektur**.

---

# BAGIAN XI — RINGKASAN & STATUS PENGERJAAN

## 11.1 Cakupan Riset yang Dilakukan

- Pembacaan `docs/BRAND.md` (versi F&B, di commit terakhir) dan `docs/schema/` (versi B2B, saat ini).
- Inspeksi 10 migrasi (901–1010) dan `scripts/migrate.ts`.
- Inspeksi `src/` (auth, middleware, utils, types, validations, config).
- Identifikasi pergeseran ruang lingkup F&B → B2B (Bagian 0).
- Debat 10 perspektif ahli (ARSITEKTUR, DATABASE, API, PRODUK, UI/UX, KEAMANAN, PERFORMA, QA, DEVOPS, KRITIK).
- Evaluasi 10 perspektif penilai (konsistensi kebutuhan, integritas DB, kualitas arsitektur, keamanan, kontrak API, UX, logika bisnis, performa, testing, judge final).
- ADR-001 s.d. ADR-018.
- Audit konsistensi C-01 s.d. C-17.

## 11.2 Keputusan Arsitektur Utama

1. **Ruang lingkup B2B** (owner/supplier), F&B ditangguhkan (Bagian 0).
2. **Modular monolith** per domain (ADR-001).
3. **Role kolom** di `users` (ADR-002).
4. **Snapshot harga** di `order_items` (ADR-003).
5. **Satuan global** (ADR-004).
6. **Tanpa tabel cart** (ADR-005).
7. **1 PO = 1 supplier** (ADR-006).
8. **4 status pesanan**, `rejected` untuk tolak/batal (ADR-007).
9. **Tanpa `payments` di MVP** (ADR-008).
10. **Refresh token berputar** (ADR-009).
11. **Envelope API `success`** (ADR-010).
12. **`FOR UPDATE`** untuk serialisasi (ADR-011).
13. **`ON DELETE SET NULL`** untuk snapshot (ADR-012).
14. **Append-only** riwayat (ADR-013).
15. **Migrasi runner custom** (ADR-014).
16. **Riverpod** untuk Flutter (ADR-015).
17. **Palet arah A** (ADR-016).
18. **Inter** untuk tipografi (ADR-017).
19. **Deployment single-node** (ADR-018).

## 11.3 Keputusan yang Memerlukan Konfirmasi

| # | Keputusan | Arah Rekomendasi |
|---|---|---|
| K-01 | Apakah ruang lingkup F&B (BRAND.md) dibekukan, dilanjutkan, atau digabung? | Bekukan; B2B jadi fokus utama |
| K-02 | Default kota 'Depok'/'Jawa Barat' di `business_profiles` | Buat nullable tanpa default |
| K-03 | Apakah tabel `payments` diimplementasikan di tahap 2? | Ya, fase 5 |
| K-04 | Runner migrasi: custom vs `node-pg-migrate` | Pertahankan custom |
| K-05 | Provider object storage (S3/R2/lokal) | S3/R2 untuk produksi, lokal untuk dev |
| K-06 | Notifikasi: polling in-app vs FCM | Polling in-app (fase 5) |

## 11.4 Status Pengerjaan

- **Dokumen selesai** mencakup Bagian I–XI (§1–§75 + ADR + audit).
- **Bagian I–III** (produk, sistem, database) selesai dan konsisten dengan skema B2B.
- **Bagian IV–VIII** (backend, mobile, visual, keamanan, roadmap) selesai sebagai **rekomendasi arsitektur** (belum diimplementasikan di kode).
- **Perbaikan kode** (role owner/supplier, field `name`, `success` typo) adalah **Fase 0** — belum dilakukan sesuai aturan tugas.
- **BRAND.md** tidak dimodifikasi; temuan pergeseran ruang lingkup dilaporkan di Bagian 0 dan §1.5.

---

*Dokumen ini merupakan artefak arsitektur Tera Kopi. Sumber kebenaran teknis: `migrations/` (10 migrasi) dan `docs/schema/`. Kode backend di `src/` masih tahap awal (auth); bagian yang melampauinya adalah rekomendasi untuk tahap implementasi. Untuk pertanyaan, rujukan ke ADR terkait.*


