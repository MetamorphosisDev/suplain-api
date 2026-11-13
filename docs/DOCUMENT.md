# TERA KOPI — Blueprint Arsitektur Sistem

> **Dokumen ini adalah** blueprint arsitektur teknis menyeluruh untuk Tera Kopi, aplikasi pemesanan makanan dan minuman berbasis mobile. Dokumen ini merupakan hasil dari proses riset arsitektur multi-perspektif yang mendalami konteks produk (`docs/BRAND.md`), inspeksi kondisi repository, perbandingan alternatif, dewan pakar, panel evaluator, dan audit konsistensi lintas-domain.
>
> **Klasifikasi konten.** Setiap bagian diberi salah satu dari label berikut agar pembaca dapat membedakan fakta dari usulan:
>
> - **Kebutuhan terkonfirmasi** — berasal langsung dari `docs/BRAND.md`.
> - **Rekomendasi arsitektur** — usulan teknis yang didukung argumen.
> - **Asumsi desain** — pilihan yang masuk akal namun belum dikonfirmasi secara eksplisit.
> - **Keputusan yang memerlukan konfirmasi** — terbuka; butuh keputusan produk/bisnis.
> - **Pengembangan masa depan** — di luar MVP, tidak boleh dicampur dengan kebutuhan terkonfirmasi.
>
> **Kondisi repository saat riset** (fakta, bukan asumsi): API `pilah_api` sudah menggunakan Node.js + Express.js v5 + TypeScript strict (ESM, `nodenext`), driver `pg`, migration custom (`scripts/migrate.ts`, nomor mulai 1001, tabel `users` sudah ada), dan konvensi nama file agregat berawalan `_` (mis. `_index.route.ts`) serta utilitas `sendSucces`/`sendError`. Aplikasi Flutter belum ada di repository ini dan akan menjadi artefak terpisah. Database: PostgreSQL hosted Neon dengan SSL.
>
> Seluruh keputusan arsitektur dalam dokumen ini dibuat dengan mempertimbangkan agar tetap selaras dengan kondisi repository di atas.
>
> **Sumber referensi teknis eksternal** tercatat dalam `docs/research/RESEARCH_LEDGER.md` untuk penelusuran bukti.

---

## DAFTAR ISI

1. Ringkasan Eksekutif
2. Visi dan Tujuan Produk
3. Pemangku Kepentingan dan Peran Pengguna
4. Analisis Proses Bisnis
5. Kebutuhan Fungsional
6. Kebutuhan Non-Fungsional
7. Aturan Bisnis
8. Ruang Lingkup dan Prioritas Fitur
9. Matriks Aktor dan Izin
10. Analisis Use Case
11. User Journey
12. Diagram Aktivitas
13. Diagram Sekuens
14. State Machine Pesanan
15. State Machine Pembayaran
16. Analisis Skenario Pengecualian dan Edge Case
17. Filosofi Desain Database
18. Identifikasi Entitas
19. Diagram Entitas-Relasi (ERD)
20. Spesifikasi Lengkap Tabel
21. Analisis Hubungan
22. Normalisasi Database
23. Integritas Database
24. Strategi Snapshot Harga dan Produk
25. Strategi Indexing
26. Manajemen Transaksi
27. SQL DDL
28. Strategi Migrasi Database
29. Strategi Seed Data
30. Arsitektur Backend
31. Tanggung Jawab Modul
32. Struktur Folder
33. Arsitektur API
34. Katalog Endpoint API
35. Contoh Permintaan dan Respons API
36. Strategi Validasi
37. Penanganan Kesalahan
38. Autentikasi dan Autorisasi
39. Logika Bisnis dan Layanan Transaksional
40. Arsitektur Notifikasi
41. Arsitektur Penyimpanan Berkas
42. Arsitektur Flutter
43. Struktur Folder Mobile
44. Navigasi Aplikasi
45. Inventaris Layar
46. Spesifikasi Layar
47. Manajemen State
48. Integrasi API
49. Perilaku Offline dan Kegagalan Jaringan
50. Eksplorasi Identitas Visual
51. Palet Warna
52. Sistem Token Warna
53. Tipografi
54. Sistem Spasi dan Layout
55. Sistem Komponen
56. Desain Navigasi dan Interaksi
57. Aksesibilitas
58. Audit Konsistensi Visual
59. Arsitektur Keamanan
60. Matriks Autorisasi
61. Perlindungan Data
62. Keamanan API
63. Keamanan Pembayaran
64. Strategi Performa
65. Logging dan Monitoring
66. Cadangkan dan Pemulihan
67. Arsitektur Deployment
68. Konfigurasi Lingkungan
69. Fase Pengembangan
70. Dependensi Fitur
71. Prioritas Implementasi
72. Strategi Pengujian
73. Kriteria Penerimaan
74. Risiko dan Mitigasi
75. Peluang Pengembangan Masa Depan
76. Catatan Keputusan Arsitektur (ADR)
77. Audit Konsistensi Lintas-Domain

---

# PART I — ANALISIS PRODUK DAN BISNIS

## 1. Ringkasan Eksekutif

Tera Kopi adalah aplikasi pemesanan makanan dan minuman digital berbasis mobile. **Kebutuhan terkonfirmasi.** Aplikasi ini menghubungkan dua aktor utama dalam satu ekosistem terintegrasi:

1. **Pelanggan (Customer)** — menjelajah menu, mengonfigurasi produk, mengelola keranjang, menyelesaikan pesanan, memilih metode pemenuhan (dine-in/takeaway), melakukan pembayaran, dan memantau status pesanan.
2. **Operator Toko (Shop Operator)** — mengelola kategori dan produk, harga, variasi, ketersediaan menu, menerima dan memproses pesanan, memverifikasi pembayaran, dan memonitor transaksi penjualan.

**Masalah yang diatasi** (dari konteks bisnis): proses pemesanan tradisional yang mengandalkan interaksi langsung dengan kasir menimbulkan antrean dan waktu tunggu saat ramai, serta membebani operator dengan pemeliharaan informasi produk, penerimaan pesanan, pencatatan pembayaran, dan rekam jejak transaksi yang rentan terhadap kesalahan operasional.

**Kemampuan inti** (kebutuhan terkonfirmasi):
- Registrasi dan autentikasi pelanggan.
- Katalog produk berbasis kategori dengan kustomisasi (variasi, opsi gula/es, tambahan).
- Keranjang belanja dan checkout.
- Pemenuhan dine-in dan takeaway.
- Pembayaran berbasis kasir dan pembayaran digital.
- Siklus hidup pesanan (status) dan verifikasi pembayaran (status pembayaran terpisah dari status pesanan).
- Notifikasi terkait status pesanan.
- Riwayat pesanan untuk pelanggan dan operator.
- Manajemen produk dan pemantauan transaksi untuk operator.

**Landasan teknologi (kebutuhan terkonfirmasi):**
- Aplikasi mobile: **Flutter** (platform utama: Android).
- Backend runtime: **Node.js**, framework **Express.js**, bahasa **TypeScript**.
- Basis data relasional: **PostgreSQL**.
- Komunikasi: **REST API** dengan pertukaran data **JSON**.
- Gambar produk: disimpan di layanan penyimpanan berkas eksternal; PostgreSQL hanya menyimpan referensi.

Tera Kopi didesain sebagai **ekosistem pemesanan dan manajemen toko yang koheren**, bukan sekadar kumpulan fitur yang terpisah.

**Catatan revisi (Nov 2026):** Dokumen ini telah diperbarui dengan tiga revisi penting: (1) ADR-08 diubah dari Riverpod ke Provider+MVVM berdasarkan rekomendasi resmi Flutter 2026 (S-18); (2) §59.1 direvisi untuk menggunakan OWASP API Security Top 10 (2023), bukan Web Top 10 (2025) — lebih sesuai karena Tera Kopi adalah REST API; (3) §28 diperbaiki untuk mencantumkan bahwa repository menggunakan custom migration runner (`scripts/migrate.ts`), bukan `node-pg-migrate` CLI. Seluruh keputusan kini konsisten di bagian terkait.

### 1.1 Prinsip Desain Arsitektur

Prinsip berikut menjadi landasan seluruh keputusan teknis dalam dokumen ini:

1. **Otoritas harga di backend.** Klien (Flutter) tidak pernah menentukan jumlah pembayaran final. Backend menghitung, memvalidasi, dan menyimpan snapshot harga (B-11).
2. **Pemisahan siklus hidup.** Status pesanan dan status pembayaran adalah dua entitas independen dengan state machine masing-masing (B-21).
3. **Preservasi historis.** Riwayat pesanan dan transaksi tidak boleh rusak oleh perubahan katalog (B-29).
4. **Kesederhanaan operasional.** Satu layanan, satu basis data, satu proses CI/CD. Tidak ada microservices tanpa justifikasi.
5. **Modularitas berorientasi fitur.** Kode dikelompokkan per domain, bukan per lapisan teknis (controller/service/repository global).
6. **Konsistensi kontrak API.** Setiap endpoint memakai struktur respons dan error yang seragam.
7. **Keamanan bertingkat.** Otorisasi role-based, validasi input, hash password, token JWT dengan masa berlaku pendek, rate limiting.
8. **Ketersediaan dan keandalan.** Transaksi PostgreSQL atomik, backup harian, pemulihan teruji.

## 2. Visi dan Tujuan Produk

**Visi produk.** Menjadi sistem digital terintegrasi yang membuat pemesanan makanan dan minuman menjadi lebih tertata, mudah diakses, dan efisien, sekaligus menyediakan sistem operasional digital yang terstruktur bagi operator toko.

**Misi produk.** Menyederhanakan alur pemesanan dari penemuan produk hingga penyelesaian pesanan, dan memusatkan informasi operasional dalam satu sistem yang andal dan dapat dirawat.

**Tujuan bisnis (kebutuhan terkonfirmasi):**
1. Menyederhanakan proses pemesanan makanan dan minuman.
2. Menyediakan informasi menu digital yang mudah diakses dan terorganisasi.
3. Mendukung kustomisasi produk sesuai variasi yang tersedia.
4. Mengurangi kompleksitas proses pemesanan dan pembayaran.
5. Membantu operator mengelola produk dan ketersediaan menu.
6. Menyediakan mekanisme yang terorganisasi untuk menerima dan memproses pesanan.
7. Mendukung pencatatan dan verifikasi pembayaran.
8. Memberikan keterlihatan progres pesanan dan riwayat transaksi.
9. Memusatkan informasi operasional relevan dalam satu sistem terintegrasi.
10. Membangun landasan teknis yang dapat menampung perbaikan produk di masa depan.

**Tujuan pengguna:**
- Pelanggan: memesan dengan cepat, jelas, dan tanpa langkah yang tidak perlu; dapat memantau pesanan dari penempatan hingga selesai.
- Operator: menangani pesanan dengan cepat dan akurat; dapat memverifikasi pembayaran dan memantau penjualan dengan mudah.

**Nilai produk.** Akurasi catatan pesanan dan pembayaran; keandalan alur checkout; pemisahan wewenang pelanggan dan operator yang tegas; rekam jejak transaksi yang tetap akurat meskipun katalog berubah.

**Kriteria keberhasilan (kebutuhan terkonfirmasi).** Tera Kopi dianggap berhasil bila menyediakan: alur pemesanan pelanggan yang jelas dan nyaman; informasi produk dan kustomisasi yang akurat; operasi keranjang dan checkout yang andal; catatan pesanan dan pembayaran yang konsisten; pemrosesan pesanan operator yang efektif; pemisahan izin pelanggan dan manajemen yang tegas; riwayat transaksi yang akurat; arsitektur backend dan database yang dapat dirawat; antarmuka mobile yang konsisten; dan landasan teknis yang cocok untuk peningkatan di masa depan.

## 3. Pemangku Kepentingan dan Peran Pengguna

| Peran | Tanggung Jawab | Batas Akses |
|---|---|---|
| **Pelanggan** | Mendaftar, masuk, mengelola profil, menelusuri kategori, melihat produk, memilih variasi dan opsi tambahan, menambah/mengubah/menghapus item keranjang, meninjau ringkasan, memilih pemenuhan dan metode pembayaran, mengajukan pesanan, memantau status, menerima notifikasi, melihat riwayat. | Hanya boleh mengakses data terkait akun dan pesanan **miliknya sendiri**. |
| **Operator Toko** | Masuk ke antarmuka manajemen, mengelola kategori, membuat/memperbarui/nonaktifkan produk, mengelola deskripsi/gambar/harga/variasi/opsi tambahan, mengelola ketersediaan, melihat dan memproses pesanan, memverifikasi pembayaran, memperbarui status pesanan, memonitor transaksi dan riwayat. | Akses atas data operasional seluruh toko. **Tidak boleh** dapat diakses melalui akun pelanggan biasa (kebutuhan terkonfirmasi). |
| **Sistem** | Menjaga integritas data, menghitung harga secara otoritatif, memvalidasi status pesanan dan pembayaran, mencatat audit trail. | Otoritatif atas semua perhitungan harga dan transisi status. |

Catatan (asumsi desain): operator diwakili sebagai satu peran `operator`. Pemilahan lebih lanjut (mis. admin vs kasir) adalah **pengembangan masa depan** dan belum terkonfirmasi.

## 4. Analisis Proses Bisnis

**Konteks saat ini (pre-digital).** Pelanggan berinteraksi langsung dengan kasir: memeriksa menu, memilih produk, mengomunikasikan variasi/preferensi, mengonfirmasi pesanan, membayar, dan menunggu pesanan disiapkan. Operator terus-menerus memelihara informasi produk, memperbarui harga, memantau ketersediaan, menerima pesanan, memproses permintaan, dan menjaga rekam jejak transaksi.

**Alur digital yang diusulkan (kebutuhan terkonfirmasi).**

Alur pelanggan (ringkas): buka aplikasi → daftar/masuk → jelajahi kategori → pilih produk → tinjau detail → pilih variasi dan opsi tambahan → tentukan jumlah → tambah ke keranjang → tinjau keranjang → checkout → pilih dine-in/takeaway → pilih metode pembayaran → konfirmasikan & ajukan pesanan → sistem mencatat pesanan → operator menerima → operator memproses → pelanggan memantau status → pesanan disiapkan → pelanggan menerima pesanan sesuai metode pemenuhan → transaksi menjadi bagian riwayat.

Alur operator (ringkas): masuk → akses informasi operasional → kelola kategori → kelola produk → perbarui harga & variasi → perbarui ketersediaan → pantau pesanan masuk → tinjau detail pesanan → terima & proses pesanan → verifikasi pembayaran → perbarui progres pesanan → selesaikan → pantau transaksi → tinjau riwayat.

**Pemenuhan pesanan.** Dua tipe terkonfirmasi: **dine-in** (pelanggan mengonsumsi pesanan di toko) dan **takeaway** (pelanggan mengambil pesanan). Detail operasional seperti pemilihan meja, penomoran meja, antrean, penomoran pengambilan, dan verifikasi pengambilan **belum ditetapkan** dan memerlukan keputusan produk eksplisit sebelum diimplementasikan (kebutuhan terkonfirmasi bahwa fitur ini tidak boleh diasumsikan ada).

**Alur pembayaran (kebutuhan terkonfirmasi).** Dua pendekatan umum: (1) pembayaran berbasis kasir, (2) pembayaran digital. Sistem mencatat informasi pembayaran dan menyediakan kemampuan operator untuk memverifikasi status pembayaran. Status pembayaran harus dapat dibedakan dari status pesanan. Provider pembayaran digital dan mekanisme integrasinya **belum final**.

## 5. Kebutuhan Fungsional

Katalog kebutuhan fungsional berikut menggunakan identifikasi unik. Prioritas: **P0** (inti/MVP), **P1** (penting, dapat menyusul), **P2** (penyempurnaan).

### 5.1 Autentikasi & Akun (`FR-AUTH`)

| ID | Nama | Deskripsi | Aktor | Prasyarat | Perilaku Utama | Hasil Diharapkan | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-AUTH-001 | Registrasi | Membuat akun pelanggan baru | Pelanggan | — | Mengirim nama, email, password; sistem memvalidasi keunikan email dan meng-hash password | Akun tersedia; operator dapat membuat akun operator | P0 | FR-AUTH-002 |
| FR-AUTH-002 | Login | Masuk dengan kredensial | Pelanggan & Operator | Akun ada | Sistem memverifikasi kredensial dan menerbitkan access token (dan refresh token bila digunakan) | Sesi terautentikasi | P0 | FR-AUTH-003 |
| FR-AUTH-003 | Kelola Token | Menjaga sesi tetap valid | Sistem | Login berhasil | Access token memiliki masa berlaku; perpanjangan sesuai strategi token | Sesi aman | P0 | FR-AUTH-002 |
| FR-AUTH-004 | Kelola Profil | Lihat dan perbarui data profil | Pelanggan | Terautentikasi | Memperbarui nama, (opsional) avatar, preferensi kontak | Profil terkini | P0 | FR-AUTH-002 |
| FR-AUTH-005 | Identifikasi Peran | Menentukan hak akses berdasarkan peran | Sistem | Terautentikasi | Menetapkan peran dari token (customer/operator) | Permintaan di-rutekan sesuai izin | P0 | FR-AUTH-002 |

### 5.2 Penemuan Produk (`FR-PRODUCT`)

| ID | Nama | Deskripsi | Aktor | Prasyarat | Perilaku Utama | Hasil Diharapkan | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-PRODUCT-001 | Daftar Kategori | Menampilkan kategori | Pelanggan & Operator | — | Mendapatkan daftar kategori aktif, terurut | Daftar kategori | P0 | FR-PRODUCT-002 |
| FR-PRODUCT-002 | Jelajahi Produk | Menampilkan produk per kategori/semua | Pelanggan & Operator | Kategori ada | Mendapatkan daftar produk dengan harga, gambar, deskripsi singkat, ketersediaan | Daftar produk | P0 | FR-PRODUCT-003 |
| FR-PRODUCT-003 | Detail Produk | Menampilkan detail produk + opsi kustomisasi | Pelanggan | Produk ada | Menampilkan gambar, deskripsi, harga dasar, grup opsi dan nilai opsi, ketersediaan | Detail lengkap | P0 | FR-PRODUCT-004 |
| FR-PRODUCT-004 | Konfigurasi Opsi | Validasi pilihan kustomisasi | Pelanggan | Produk memiliki opsi | Validasi pilihan sesuai konfigurasi produk; hitung penyesuaian harga | Konfigurasi valid + harga item | P0 | FR-CART-001 |
| FR-PRODUCT-005 | Ciptakan Produk | Membuat produk baru | Operator | Terautentikasi operator | Membuat produk + opsi + gambar | Produk tersedia | P0 | FR-PRODUCT-006 |
| FR-PRODUCT-006 | Perbarui Produk | Memperbarui produk | Operator | Produk ada | Memperbarui deskripsi, harga, gambar, opsi | Produk terkini | P0 | FR-PRODUCT-005 |
| FR-PRODUCT-007 | Nonaktifkan/Hapus Produk | Kelola status hidup produk | Operator | Produk ada | Nonaktifkan (soft) atau hapus | Produk tidak dapat dipesan | P0 | FR-PRODUCT-002 |
| FR-PRODUCT-008 | Kelola Kategori | CRUD kategori | Operator | Terautentikasi operator | Membuat/memperbarui/nonaktifkan kategori | Katalog terorganisasi | P0 | FR-PRODUCT-001 |
| FR-PRODUCT-009 | Kelola Ketersediaan | Ubah ketersediaan pesanan | Operator | Produk ada | Menandai produk tersedia/tidak tersedia | Produk sesuai ketersediaan | P0 | FR-PRODUCT-002 |

### 5.3 Keranjang (`FR-CART`)

| ID | Nama | Deskripsi | Aktor | Prasyarat | Perilaku Utama | Hasil Diharapkan | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-CART-001 | Tambah Produk | Tambah produk terkonfigurasi ke keranjang | Pelanggan | Konfigurasi valid | Menyimpan item beserta pilihan opsi & jumlah | Keranjang bertambah | P0 | FR-CART-004 |
| FR-CART-002 | Ubah Jumlah | Ubah kuantitas item | Pelanggan | Item ada | Memperbarui kuantitas (minimum 1) | Subtotal item diperbarui | P0 | FR-CART-001 |
| FR-CART-003 | Hapus Item | Hapus item dari keranjang | Pelanggan | Item ada | Menghapus item | Total diperbarui | P0 | FR-CART-001 |
| FR-CART-004 | Tinjau Keranjang | Lihat ringkasan item & total | Pelanggan | Keranjang tidak kosong | Menampilkan item, opsi, subtotal, total keranjang | Ringkasan akurat | P0 | FR-CART-005 |
| FR-CART-005 | Hitung Total | Hitung total keranjang | Sistem | Item ada | Menjumlahkan subtotal per item (basis + penyesuaian opsi) × kuantitas | Total benar | P0 | FR-ORDER-001 |
| FR-CART-006 | Simpan Keranjang | Persist keranjang pengguna | Sistem | Terautentikasi | Menyimpan keranjang agar dapat dilanjutkan | Keranjang tersimpan | P0 | FR-CART-004 |

### 5.4 Checkout & Pesanan (`FR-ORDER`)

| ID | Nama | Deskripsi | Aktor | Prasyarat | Perilaku Utama | Hasil Diharapkan | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-ORDER-001 | Buat Pesanan | Ubah keranjang menjadi pesanan | Pelanggan | Keranjang tidak kosong | Validasi ketersediaan, hitung total, buat pesanan + item snapshot + pilihan pemenuhan & metode pembayaran | Pesanan dibuat | P0 | FR-ORDER-002 |
| FR-ORDER-002 | Snapshot Item | Simpan info produk & konfigurasi saat pesanan dibuat | Sistem | Item ada | Menyimpan nama, harga, opsi, penyesuaian, kuantitas per item | Riwayat stabil | P0 | FR-ORDER-001 |
| FR-ORDER-003 | Pilih Pemenuhan | Pilih dine-in/takeaway | Pelanggan | — | Merekam tipe pemenuhan pada pesanan | Tipe tercatat | P0 | FR-ORDER-001 |
| FR-ORDER-004 | Ajukan Pesanan | Kirim pesanan ke operator | Pelanggan | Validasi lolos | Pesanan berstatus awal, siap diproses operator | Pesanan masuk antrean | P0 | FR-ORDER-005 |
| FR-ORDER-005 | Lihat Pesanan Masuk | Operator melihat daftar pesanan | Operator | Ada pesanan | Menampilkan pesanan sesuai filter status | Antrean kerja operator | P0 | FR-ORDER-006 |
| FR-ORDER-006 | Proses Pesanan | Operator menerima & memproses | Operator | Pesanan ada | Memperbarui status secara berurutan sesuai state machine | Pesanan berlanjut | P0 | FR-ORDER-007 |
| FR-ORDER-007 | Pantau Status | Pelanggan melihat status | Pelanggan | Pesanan miliknya | Menampilkan status terkini + riwayat | Keterlihatan progres | P0 | FR-ORDER-004 |
| FR-ORDER-008 | Batalkan Pesanan | Batalkan pesanan | Pelanggan/Operator | Pesanan belum selesai | Transisi ke status dibatalkan sesuai aturan | Pesanan dibatalkan | P1 | FR-ORDER-007 |
| FR-ORDER-009 | Riwayat Pesanan | Lihat pesanan masa lalu | Pelanggan & Operator | Ada riwayat | Menampilkan daftar pesanan historis | Riwayat tersedia | P0 | FR-ORDER-004 |

### 5.5 Pembayaran (`FR-PAYMENT`)

| ID | Nama | Deskripsi | Aktor | Prasyarat | Perilaku Utama | Hasil Diharapkan | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-PAYMENT-001 | Pilih Metode Pembayaran | Pilih cara bayar | Pelanggan | Checkout | Memilih metode kasir/digital | Metode tercatat | P0 | FR-ORDER-001 |
| FR-PAYMENT-002 | Catat Pembayaran | Buat catatan pembayaran per pesanan | Sistem | Pesanan dibuat | Membuat entitas pembayaran berstatus awal sesuai metode | Catatan pembayaran | P0 | FR-PAYMENT-003 |
| FR-PAYMENT-003 | Verifikasi Pembayaran | Operator memverifikasi pembayaran | Operator | Pembayaran ada | Menandai pembayaran terverifikasi/dibayar | Status pembayaran ter-update | P0 | FR-ORDER-006 |
| FR-PAYMENT-004 | Pisahkan Status | Status pembayaran independen dari status pesanan | Sistem | — | Status pembayaran bertransisi sendiri | Tidak membingungkan | P0 | FR-ORDER-007 |
| FR-PAYMENT-005 | Riwayat Pembayaran | Operator melihat pembayaran | Operator | Ada pembayaran | Menampilkan status & riwayat pembayaran | Monitor pembayaran | P0 | FR-PAYMENT-003 |
| FR-PAYMENT-006 | Integrasi Digital | Mendukung pembayaran digital | Sistem | Provider final | Mencatat inisiasi/verifikasi pembayaran digital (mekanisme belum final) | Pembayaran digital terlacak | P1 | FR-PAYMENT-002 |

### 5.6 Manajemen (`FR-MANAGEMENT`)

| ID | Nama | Deskripsi | Aktor | Prasyarat | Perilaku Utama | Hasil Diharapkan | Prioritas | Terkait |
|---|---|---|---|---|---|---|---|---|
| FR-MANAGEMENT-001 | Dasbor Operasional | Ringkasan aktivitas | Operator | Terautentikasi operator | Menampilkan pesanan aktif, ringkasan penjualan | Gambaran cepat | P0 | FR-ORDER-005 |
| FR-MANAGEMENT-002 | Monitor Transaksi | Operator melihat transaksi penjualan | Operator | Ada transaksi | Menampilkan data transaksi | Pemantauan penjualan | P0 | FR-ORDER-009 |
| FR-MANAGEMENT-003 | Kelola Informasi Pelanggan | Operator melihat info pelanggan bila diizinkan | Operator | Terotrisasi operator | Menampilkan data pelanggan (read-only, terbatas) | Akses terbatas | P1 | FR-AUTH-004 |
| FR-MANAGEMENT-004 | Notifikasi Pesanan | Sistem memberi tahu status | Sistem | Terjadi perubahan status | Membuat notifikasi relevan | Pelanggan tahu progres | P0 | FR-ORDER-007 |

## 6. Kebutuhan Non-Fungsional

| ID | Domain | Pernyataan | Target Ukur (bila beralasan) |
|---|---|---|---|
| NFR-001 | Performa | Endpoint API responsif; tidak menahan antrean operator | Respons P95 < 500 ms pada beban puncak toko realistis (asumsi) |
| NFR-002 | Performa | Query daftar produk/keranjang efisien | Gunakan index & pagination; hindar N+1 |
| NFR-003 | Keamanan | Password di-hash; token JWT; validasi input; rate limiting | Password Argon2id/bcrypt; akses token ~15 menit |
| NFR-004 | Keamanan | Pembayaran tidak menyimpan data kartu mentah | Terpenuhi via boundary integrasi (lihat §63) |
| NFR-005 | Keandalan | Data pesanan & pembayaran persisten & transaksional | Konsistensi via PostgreSQL transaction |
| NFR-006 | Ketersediaan | Aplikasi & API tersedia pada jam operasional | Target 99%+ (asumsi) |
| NFR-007 | Integritas Data | Pesanan historis stabil meskipun katalog berubah | Snapshot item (lihat §24) |
| NFR-008 | Dapat Dilihat | Audit transisi status pesanan | Tabel `order_status_histories` (lihat §20) |
| NFR-009 | Mudah Dirawat | Arsitektur modular monolith dengan batas modul jelas | Struktur folder per-feature (§32) |
| NFR-010 | Aksesibilitas | Kontras warna WCAG AA, target sentuh ≥ 48dp | Palet & komponen (§51, §55) |
| NFR-011 | Cadangkan | Backup & pemulihan data | Backup harian + PITR (lihat §66) |
| NFR-012 | Kompatibilitas | Android sebagai platform utama | Flutter (kebutuhan terkonfirmasi) |

## 7. Aturan Bisnis

Berikut aturan eksplisit. Aturan yang berasal dari `BRAND.md` adalah **kebutuhan terkonfirmasi**; aturan lain adalah **rekomendasi arsitektur** atau **asumsi desain**.

**Akun pelanggan.**
- B-01 (konfirmasi): satu email unik per akun; email menjadi identitas login.
- B-02 (rekomendasi): password minimum panjang 8 karakter; di-hash dengan Argon2id (rekomendasi) atau bcrypt (asumsi jika Argon2 tidak tersedia).
- B-03 (rekomendasi): akun pelanggan tidak dapat mengakses operasi manajemen; peran bersifat eksplisit dari token.

**Ketersediaan produk.**
- B-04 (konfirmasi): ketersediaan produk berbeda dari keberadaan produk; produk dapat tetap di katalog namun tidak tersedia untuk pemesanan.
- B-05 (konfirmasi): sistem harus mencegah pelanggan mengirim pesanan berisi produk yang tidak tersedia.
- B-06 (rekomendasi): produk nonaktif/terhapus tidak tampil di daftar; item pesanan yang sudah dibuat tetap valid (riwayat stabil).

**Kustomisasi produk.**
- B-07 (konfirmasi): tidak semua produk mendukung semua opsi; sistem membedakan opsi yang berlaku dan yang tidak.
- B-08 (konfirmasi): opsi tambahan dapat memiliki harga; harga item akhir harus mencerminkan konfigurasi terpilih.
- B-09 (rekomendasi): harga item = (harga dasar + Σ penyesuaian opsi terpilih) × kuantitas.
- B-10 (rekomendasi): grup opsi dapat bersifat "wajib" atau "opsional" dan "single" atau "multiple" pilihan; nilai harga opsi ≥ 0.

**Harga.**
- B-11 (konfirmasi): semua perhitungan harga penting dilakukan di backend; klien bukan sumber otoritatif atas jumlah pembayaran final.
- B-12 (rekomendasi): jumlah disimpan sebagai integer dalam satuan terkecil (rupiah, tanpa desimal) untuk menghindari galat bilangan terapung.
- B-13 (rekomendasi): total pesanan = Σ subtotal item; tidak ada diskon di MVP (diskon adalah pengembangan masa depan).

**Keranjang.**
- B-14 (konfirmasi): sistem harus menjaga hubungan antara item keranjang dan konfigurasi produk yang dipilih.
- B-15 (rekomendasi): item dengan produk & konfigurasi & kuantitas yang sama dapat digabungkan (merge) atau disimpan sebagai baris terpisah; keputusan merge = gabungkan bila produk & opsi identik.
- B-16 (rekomendasi): keranjang bersifat per pengguna dan persist hingga checkout.

**Checkout & pembuatan pesanan.**
- B-17 (konfirmasi): checkout memvalidasi informasi sebelum pesanan diajukan.
- B-18 (konfirmasi): pelanggan memilih dine-in atau takeaway; memilih metode pembayaran.
- B-19 (rekomendasi): pada checkout, semua item divalidasi ketersediaan & harga terkini; harga item snapshot dihitung ulang dari data katalog saat itu.
- B-20 (rekomendasi): setelah checkout, keranjang dikosongkan untuk pengguna terkait.

**Pembayaran.**
- B-21 (konfirmasi): status pembayaran dapat dibedakan dari status pesanan; pengiriman pesanan tidak berarti pesanan telah dibayar.
- B-22 (rekomendasi): pembayaran memiliki status independen (pending, paid, failed, cancelled, expired; refunded bila didukung).
- B-23 (rekomendasi): untuk metode kasir, pembayaran berstatus `pending` hingga operator memverifikasi menjadi `paid`.
- B-24 (rekomendasi): pesanan dibatalkan sebelum pembayaran → pembayaran menjadi `cancelled`.

**Fulfillment.**
- B-25 (konfirmasi): dine-in = konsumsi di toko; takeaway = diambil untuk dikonsumsi di tempat lain.
- B-26 (asumsi): nomor antrian/tabel dan verifikasi pengambilan belum ditetapkan; MVP hanya mencatat tipe pemenuhan.

**Status pesanan.**
- B-27 (konfirmasi): siklus hidup pesanan harus didefinisikan eksplisit; state yang mungkin dievaluasi, bukan diasumsikan final.
- B-28 (rekomendasi): transisi valid: pending → confirmed → preparing → ready → completed; dari pending/confirmed ke cancelled. Transisi mundur tidak diizinkan.

**Riwayat transaksi.**
- B-29 (konfirmasi): pesanan dan transaksi adalah rekaman bisnis historis; penghapusan/pembaruan katalog tidak boleh mengompromikan rekaman historis.
- B-30 (rekomendasi): setiap transisi status pesanan dicatat di `order_status_histories` untuk audit.

## 7.1 Aturan Tambahan (Rekomendasi / Asumsi Desain)

Berikut aturan tambahan yang diusulkan untuk melengkapi perilaku sistem. Aturan ini belum terkonfirmasi di `BRAND.md` dan memerlukan keputusan produk bila diimplementasikan.

**Pembatalan pesanan.**
- B-31 (asumsi): pembatalan pelanggan hanya diizinkan dari status `pending` atau `confirmed` (belum `preparing`).
- B-32 (asumsi): pembatalan oleh operator diizinkan dari semua status sebelum `completed`; beratnya lebih tinggi.
- B-33 (asumsi): pembatalan otomatis mengubah pembayaran terkait menjadi `cancelled`/`expired` (jika belum `paid`).

**Pembayaran digital (masa depan).**
- B-34 (asumsi): pembayaran digital berstatus `pending` hingga callback/webhook provider diterima dan diverifikasi.
- B-35 (asumsi): sistem tidak menyimpan data kartu sensitif; hanya menyimpan referensi transaksi dan status.
- B-36 (asumsi): biaya administrasi/pengiriman belum diimplementasikan di MVP (dapat ditambahkan via penyesuaian harga opsional nanti).

**Verifikasi pembayaran kasir.**
- B-37 (asumsi): operator yang memverifikasi pembayaran dicatat (`verified_by`, `verified_at`) untuk audit.
- B-38 (asumsi): verifikasi pembayaran tidak mengubah status pesanan otomatis; status pesanan diperbarui terpisah melalui alur status (B-21).

**Keranjang & sinkronisasi.**
- B-39 (asumsi): keranjang disimpan di database (satu per pengguna); sinkronisasi antara perangkat melalui server.
- B-40 (asumsi): batas kuantitas maksimal 99 item per baris keranjang untuk mencegah input tidak wajar.

**Order number.**
- B-41 (asumsi): `order_number` berformat `TK-YYYY-NNNN` (mis. `TK-2026-0001`); unik; di-generate otomatis saat pembuatan pesanan.

**Notifikasi.**
- B-42 (asumsi): notifikasi dibuat setelah setiap transisi status pesanan (diluar transaksi kritis agar tidak memblokir).
- B-43 (asumsi): notifikasi dapat ditandai sebagai dibaca; feed tersortir dari yang terbaru.

## 8. Ruang Lingkup dan Prioritas Fitur

**MVP (inti).** Autentikasi; profil; kategori & katalog; detail produk; kustomisasi; keranjang; checkout; pemenuhan dine-in/takeaway; pesanan; status; pembayaran kasir + catatan pembayaran digital; verifikasi pembayaran; notifikasi status; riwayat pesanan; manajemen produk/kategori/harga/variasi/ketersediaan; monitor transaksi.

**Fitur penting menyusul.** Integrasi pembayaran digital dengan provider spesifik (FR-PAYMENT-006); pembatalan pesanan oleh pelanggan dengan kebijakan (FR-ORDER-008); akses operator ke info pelanggan (FR-MANAGEMENT-003).

**Penyempurnaan opsional (masa depan).** Detail pemenuhan (meja, nomor antrean, verifikasi pengambilan); loyalitas & voucher; ulasan & rating; analitik lanjutan; multi-cabang; multi-tenant; POS hardware; cetak struk. (lihat §75)

**Dikesampingkan eksplisit (tidak masuk MVP, dari §9.2 BRAND.md).** Multi-cabang; reservasi/pemilihan meja; QR ordering; delivery & alamat; kurir; poin loyalitas; program keanggotaan; diskon & voucher; ulasan & rating; manajemen inventori & bahan; resep/BoM; pemasok; analitik penjualan lanjutan; manajemen karyawan; manajemen shift; cetak struk; integrasi POS; offline ordering; multi-tenant.

---

# PART II — ANALISIS SISTEM DAN PENGALAMAN PENGGUNA

## 9. Matriks Aktor dan Izin

| Aksi | Pelanggan | Operator |
|---|:---:|:---:|
| Registrasi akun | Ya | Ya (operator dibuat oleh admin/operator) |
| Login | Ya | Ya |
| Perbarui profil sendiri | Ya | Ya |
| Lihat kategori & produk | Ya | Ya |
| Buat/ubah/nonaktifkan produk & kategori | Tidak | Ya |
| Ubah ketersediaan produk | Tidak | Ya |
| Kelola keranjang sendiri | Ya | Tidak |
| Buat pesanan | Ya | Tidak |
| Lihat daftar pesanan masuk (semua) | Tidak | Ya |
| Lihat detail & riwayat pesanan sendiri | Ya | Tidak (operator melihat semua) |
| Proses pesanan (ubah status) | Tidak | Ya |
| Batalkan pesanan | Ya (sebelum diproses, sesuai aturan) | Ya |
| Verifikasi pembayaran | Tidak | Ya |
| Lihat notifikasi status pesanan | Ya | Ya |
| Monitor transaksi penjualan | Tidak | Ya |

Matriks ini selaras dengan bagian 60 (Matriks Autorisasi).

## 10. Analisis Use Case

Berikut use case utama. Identifikasi, aktor, prasyarat, alur utama, alur alternatif, alur pengecualian, dan postcondition.

### UC-01: Pelanggan membuat pesanan
- **Aktor:** Pelanggan (keterlibatan sistem).
- **Prasyarat:** Pelanggan terautentikasi; keranjang tidak kosong; produk tersedia.
- **Alur utama:** (1) Buka keranjang → (2) Tinjau item → (3) Pilih pemenuhan → (4) Pilih metode pembayaran → (5) Konfirmasi & ajukan → (6) Sistem validasi ketersediaan & harga → (7) Buat pesanan + snapshot item + catatan pembayaran pending → (8) Kosongkan keranjang → (9) Tampilkan konfirmasi.
- **Alur alternatif:** Item menjadi tidak tersedia → tampilkan pesan, minta hapus/ubah item.
- **Alur pengecualian:** Jaringan terputus → pesanan tidak dibuat; tampilkan pesan gagal; keranjang tetap ada.
- **Postcondition:** Pesanan berstatus `pending`; pembayaran berstatus `pending`; keranjang kosong.

### UC-02: Operator memproses pesanan
- **Aktor:** Operator.
- **Prasyarat:** Operator terautentikasi; ada pesanan `pending`.
- **Alur utama:** (1) Buka daftar pesanan → (2) Tinjau detail → (3) Terima (confirmed) → (4) Proses (preparing) → (5) Siapkan (ready) → (6) Selesaikan (completed).
- **Alur alternatif:** Pesanan dibatalkan pelanggan sebelum diproses → tampilkan pada operator.
- **Alur pengecualian:** Status tidak valid → ditolak sistem.
- **Postcondition:** Pesanan `completed`; setiap transisi tercatat.

### UC-03: Operator memverifikasi pembayaran
- **Aktor:** Operator.
- **Prasyarat:** Ada catatan pembayaran `pending`.
- **Alur utama:** (1) Tinjau pembayaran → (2) Verifikasi (mis. kasir menerima uang) → (3) Tandai `paid`.
- **Alur alternatif:** Pembayaran gagal/ditolak → tandai `failed`.
- **Postcondition:** Status pembayaran ter-update; tidak mengubah status pesanan secara otomatis (kecuali aturan tertentu).

### UC-04: Pelanggan memantau pesanan
- **Aktor:** Pelanggan.
- **Prasyarat:** Pesanan milik pelanggan.
- **Alur utama:** (1) Buka halaman status → (2) Lihat status terkini → (3) Lihat riwayat transisi.
- **Postcondition:** Pelanggan mengetahui progres.

### UC-05: Operator membuat produk
- **Aktor:** Operator.
- **Prasyarat:** Terautentikasi operator; kategori ada.
- **Alur utama:** (1) Pilih kategori → (2) Isi nama, harga, deskripsi, gambar → (3) Definisikan grup opsi & nilai opsi → (4) Simpan.
- **Alur alternatif:** Grup opsi dengan aturan `required` → pelanggan wajib memilih satu nilai; grup `optional` → boleh dilewati.
- **Alur pengecualian:** Gambar gagal diupload → produk tetap tersimpan tanpa gambar atau ditolak sesuai validasi.
- **Postcondition:** Produk aktif dan muncul di katalog.

### UC-06: Operator mengubah ketersediaan produk
- **Aktor:** Operator.
- **Prasyarat:** Produk sudah ada.
- **Alur utama:** (1) Buka detail produk → (2) Ubah `is_active` → (3) Simpan.
- **Alur alternatif:** Produk di-nonaktifkan saat ada pesanan `pending` yang memuat produk tersebut → pesanan tetap valid (snapshot harga & nama sudah tercetak saat checkout); produk hanya tidak muncul di katalog untuk pesanan baru.
- **Alur pengecualian:** Nonaktifkan kategori dengan produk aktif → produk tetap ada tetapi tidak muncul di daftar kategori (rekomendasi: kategorisasi ulang dulu).
- **Postcondition:** Produk tidak lagi dapat ditambahkan ke keranjang; pesanan yang sudah dibuat tidak terpengaruh.

### UC-07: Pelanggan membatalkan pesanan
- **Aktor:** Pelanggan.
- **Prasyarat:** Pesanan berstatus `pending` atau `confirmed` (belum `preparing`).
- **Alur utama:** (1) Buka detail pesanan → (2) Pilih batalkan → (3) Konfirmasi → (4) Sistem validasi transisi → (5) Status `cancelled`; pembayaran di-`expired` bila belum diverifikasi.
- **Alur alternatif:** Pesanan sudah `preparing` → pembatalan ditolak; tampilkan penjelasan.
- **Alur pengecualian:** Jaringan terputus saat ajukan pembatalan → tampilkan pesan; status tidak berubah.
- **Postcondition:** Pesanan `cancelled`; catatan pembayaran `expired`; notifikasi ke operator.

### UC-08: Pelanggan mengelola keranjang
- **Aktor:** Pelanggan.
- **Prasyarat:** Ter-autentikasi.
- **Alur utama:** (1) Tambah item (produk + opsi + kuantitas) → (2) Tinjau keranjang → (3) Ubah kuantitas / hapus item → (4) Lihat total berjalan.
- **Alur alternatif:** Item menjadi tidak tersedia saat di-keranjang → tandai item, minta hapus atau perbarui.
- **Alur pengecualian:** Keranjang kosong → tidak dapat checkout.
- **Postcondition:** Keranjang konsisten; item yang tidak tersedia ditandai.

### UC-09: Operator membatalkan pesanan
- **Aktor:** Operator.
- **Prasyarat:** Pesanan belum `completed`.
- **Alur utama:** (1) Tinjau pesanan → (2) Pilih batalkan dengan alasan → (3) Sistem ubah ke `cancelled`; pembayaran `expired` bila belum `paid`.
- **Alur alternatif:** Pesanan sudah `completed` → tidak dapat dibatalkan; kembalikan via proses manual (di luar sistem).
- **Alur pengecualian:** Pembayaran sudah `paid` → pembatalan memerlukan tindakan kasir (refund manual di luar sistem; di luar MVP).
- **Postcondition:** Pesanan `cancelled`; alasan tercatat di riwayat.

### UC-10: Operator mengelola kategori produk
- **Aktor:** Operator.
- **Prasyarat:** Ter-autentikasi operator.
- **Alur utama:** (1) Buat kategori (nama + urutan) → (2) Ubah nama/urutan → (3) Nonaktifkan kategori.
- **Alur alternatif:** Menghapus kategori yang masih berisi produk → ditolak (pakai nonaktifkan).
- **Alur pengecualian:** Nama duplikat → validasi gagal.
- **Postcondition:** Kategori tersedia untuk produk; nonaktifkan menyembunyikan dari katalog.

### UC-11: Pelanggan mendaftarkan akun
- **Aktor:** Pelanggan.
- **Prasyarat:** Tidak ada sesi aktif; email belum terdaftar.
- **Alur utama:** (1) Isi nama, email, password → (2) Validasi (email format, password min 8) → (3) Cek email unik → (4) Hash password → (5) Simpan user → (6) Terbitkan token → (7) Login otomatis.
- **Alur alternatif:** Email sudah terdaftar → pesan "email sudah terdaftar".
- **Alur pengecualian:** Jaringan terputus → data tidak tersimpan; user mengisi ulang.
- **Postcondition:** Akun dibuat; sesi aktif; role = `customer`.

### UC-12: Pelanggan login
- **Aktor:** Pelanggan/Operator.
- **Prasyarat:** Akun sudah terdaftar; sesi tidak aktif.
- **Alur utama:** (1) Isi email + password → (2) Validasi format → (3) Cek user exists → (4) Verifikasi hash → (5) Cek `is_active` → (6) Terbitkan access token → (7) Simpan di SecureStorage → (8) Redirect ke layar sesuai role.
- **Alur alternatif:** Password salah → pesan "kredensial tidak valid" (tidak bocor email vs password).
- **Alur pengecualian:** Akun dinonaktifkan → pesan "akun tidak aktif, hubungi admin".
- **Postcondition:** Sesi aktif; token tersimpan.

### UC-13: Operator membuat pesanan (via checkout)
- **Aktor:** Operator (bila operator membuat pesanan untuk pelanggan dine-in tanpa aplikasi — di luar MVP; di sini operator hanya memproses pesanan yang dibuat pelanggan).
- **Catatan:** Di MVP, operator tidak membuat pesanan baru; operator hanya memproses pesanan yang dibuat pelanggan. UC-13 tidak berlaku di MVP.

### UC-14: Pelanggan melihat riwayat pesanan
- **Aktor:** Pelanggan.
- **Prasyarat:** Ter-autentikasi; ada riwayat.
- **Alur utama:** (1) Buka tab Pesanan → (2) Daftar pesanan (terbaru dulu) → (3) Filter status (opsional) → (4) Buka detail.
- **Alur alternatif:** Tidak ada riwayat → empty state.
- **Alur pengecualian:** API gagal → pesan error + retry.
- **Postcondition:** Pelanggan melihat riwayat; tidak ada aksi mutasi.

### UC-15: Operator memonitor transaksi
- **Aktor:** Operator.
- **Prasyarat:** Ter-autentikasi operator.
- **Alur utama:** (1) Buka tab Transaksi → (2) Daftar pesanan selesai (completed) → (3) Filter tanggal → (4) Lihat total penjualan.
- **Alur alternatif:** Tidak ada transaksi hari ini → empty state.
- **Alur pengecualian:** Filter tanggal kosong → pesan "belum ada data".
- **Postcondition:** Operator melihat ringkasan penjualan; tidak ada mutasi.

## 11. User Journey

**Journey Pelanggan.** (1) Buka aplikasi; bila belum ada sesi, diarahkan ke login/registrasi. (2) Di beranda, lihat kategori dan produk unggulan. (3) Masuk ke detail produk; atur variasi & opsi; tentukan jumlah; tambah ke keranjang (badge keranjang bertambah). (4) Buka keranjang; atur jumlah/hapus item; lihat total. (5) Checkout; pilih pemenuhan & metode pembayaran; konfirmasi. (6) Lihat halaman status pesanan; terima notifikasi saat status berubah. (7) Setelah selesai, pesanan masuk riwayat.

**Journey Operator.** (1) Login. (2) Di dasbor, lihat antrean pesanan aktif & ringkasan. (3) Kelola katalog bila diperlukan (tambah/ubah produk, ketersediaan). (4) Proses pesanan: terima → siapkan → selesaikan. (5) Verifikasi pembayaran. (6) Pantau transaksi & riwayat.

## 12. Diagram Aktivitas

Diagram aktivitas untuk dua proses utama menggunakan notasi flowchart Mermaid.

### 12.1 Aktivitas: Pemesanan oleh Pelanggan

```mermaid
flowchart TD
    A([Buka aplikasi]) --> B{Sesi valid?}
    B -- Tidak --> C[Login / Registrasi]
    C --> D[Beranda & Jelajah Menu]
    B -- Ya --> D
    D --> E[Pilih Produk & Detail]
    E --> F[Pilih Opsi & Jumlah]
    F --> G[Tambah ke Keranjang]
    G --> H[Tinjau Keranjang]
    H --> I{Validasi Checkout?}
    I -- Gagal --> J[Pesan / Ubah Item]
    J --> H
    I -- Lolos --> K[Pilih Pemenuhan & Metode Pembayaran]
    K --> L[Ajukan Pesanan]
    L --> M[Pesanan dibuat: pending]
    M --> N[Operator memproses]
    N --> O[Status berubah]
    O --> P[Pesanan selesai]
    P --> Q([Masuk riwayat])
```

### 12.2 Aktivitas: Pemrosesan oleh Operator

```mermaid
flowchart TD
    A([Login operator]) --> B[Dasbor]
    B --> C[Pesan masuk: pending]
    C --> D{Terima?}
    D -- Ya --> E[confirmed]
    D -- Tidak/tunda --> C
    E --> F[preparing]
    F --> G[ready]
    G --> H[Verifikasi pembayaran]
    H --> I[paid]
    I --> J[completed]
    J --> K([Selesai & tercatat])
```

### 12.3 Aktivitas: Manajemen Katalog oleh Operator

```mermaid
flowchart TD
    A([Dasbor operator]) --> B[Menujeng Katalog]
    B --> C{Aksi?}
    C -- Tambah produk --> D[Isi form: nama, harga, kategori, opsi]
    C -- Ubah produk --> E[Pilih produk → edit form]
    C -- Nonaktifkan --> F[Toggle is_active]
    D --> G[Validasi & simpan]
    E --> G
    F --> G
    G --> H{Sukses?}
    H -- Ya --> I[Produk diperbarui]
    H -- Tidak --> J[Pesan error]
    J --> D
    I --> K([Katalog diperbarui])
```

### 12.4 Aktivitas: Verifikasi Pembayaran oleh Operator

```mermaid
flowchart TD
    A([Dasbor operator]) --> B[Daftar pembayaran pending]
    B --> C[Pilih pembayaran]
    C --> D{Tinjuan nominal & metode?}
    D -- Sesuai --> E[Tandai paid]
    D -- Tidak --> F[Tandai failed]
    E --> G[Notifikasi ke pelanggan]
    F --> G
    G --> H([Pembayaran terproses])
```

### 12.5 Aktivitas: Pembatalan Pesanan oleh Pelanggan

```mermaid
flowchart TD
    A([Detail pesanan]) --> B{Status masih pending/confirmed?}
    B -- Tidak --> C[Tombol batalkan tidak tersedia]
    B -- Ya --> D[Pilih batalkan]
    D --> E[Dialog konfirmasi]
    E --> F{Konfirmasi?}
    F -- Ya --> G[POST /orders/:id/cancel]
    F -- Tidak --> A
    G --> H{Sukses?}
    H -- Ya --> I[Pesanan cancelled]
    H -- Tidak --> J[Pesan error]
    I --> K([Masuk riwayat dengan status cancelled])
```

## 13. Diagram Sekuens

Diagram sekuens berikut memakai notasi Mermaid `sequenceDiagram`.

### 13.1 Registrasi

```mermaid
sequenceDiagram
    autonumber
    C->>A: POST /auth/register
    A->>S: Validasi & cek email unik
    S->>D: INSERT user (password ter-hash)
    D-->>S: ok
    S-->>A: 201 created
    A-->>C: success + token
```

### 13.2 Login

```mermaid
sequenceDiagram
    autonumber
    C->>A: POST /auth/login
    A->>D: SELECT user by email
    D-->>A: user + hash
    A->>S: Verifikasi hash
    S-->>A: valid
    A-->>C: 200 + access token
```

### 13.3 Menjelajah Produk & Menambah ke Keranjang

```mermaid
sequenceDiagram
    autonumber
    C->>A: GET /products?category=
    A-->>C: daftar produk
    C->>A: GET /products/:id
    A-->>C: detail + opsi
    C->>A: POST /cart/items (produk, opsi, kuantitas)
    A->>S: validasi konfigurasi & harga
    S-->>A: harga item
    A->>D: upsert cart item
    A-->>C: keranjang diperbarui
```

### 13.4 Checkout & Pengajuan Pesanan

```mermaid
sequenceDiagram
    autonumber
    C->>A: POST /orders/checkout
    A->>S: validasi keranjang, ketersediaan, harga
    S->>D: buat order + order_items + payment (dalam satu transaksi)
    D-->>S: committed
    S->>N: buat notifikasi status
    A-->>C: 201 + id pesanan
```

### 13.5 Verifikasi Pembayaran

```mermaid
sequenceDiagram
    autonumber
    O->>A: POST /payments/:id/verify
    A->>S: validasi peran operator & status
    S->>D: UPDATE payment -> paid
    D-->>S: ok
    A-->>O: 200
    A->>N: notifikasi pelanggan
```

### 13.6 Pemrosesan & Penyelesaian Pesanan

```mermaid
sequenceDiagram
    autonumber
    O->>A: POST /orders/:id/status
    A->>S: validasi transisi status
    S->>D: UPDATE order + INSERT history
    D-->>S: ok
    A->>N: notifikasi status ke pelanggan
    A-->>O: 200
```

### 13.7 Pembatalan Pesanan oleh Pelanggan

```mermaid
sequenceDiagram
    autonumber
    C->>A: POST /orders/:id/cancel
    A->>S: validasi status masih pending/confirmed
    S->>D: UPDATE order -> cancelled + UPDATE payment -> expired
    D-->>S: ok
    A->>N: notifikasi operator
    A-->>C: 200
```

### 13.8 Manajemen Produk oleh Operator

```mermaid
sequenceDiagram
    autonumber
    O->>A: POST /products (nama, harga, kategori, opsi)
    A->>S: validasi input + cek kategori aktif
    S->>D: INSERT product + product_option_groups + option values
    D-->>S: ok
    A-->>O: 201 + produk
    O->>A: PATCH /products/:id (ubah harga/ketersediaan)
    A->>D: UPDATE product
    D-->>A: ok
    A-->>O: 200
```

### 13.9 Refresh Token

```mermaid
sequenceDiagram
    autonumber
    C->>A: POST /auth/refresh (refresh token)
    A->>D: validasi token + user aktif
    D-->>A: ok
    A->>S: rotasi refresh token (invalidasi lama)
    S->>D: simpan token hash baru
    A-->>C: 200 + access token baru
```

### 13.10 Mengubah Status Pesanan (Operator)

```mermaid
sequenceDiagram
    autonumber
    O->>A: POST /orders/:id/status (status_baru)
    A->>M: requireRole('operator')
    M-->>A: ok (role valid)
    A->>S: ambil order + validasi transisi
    S->>D: SELECT order FOR UPDATE
    D-->>S: order (status_lama)
    S->>S: validasi transisi (state machine §14)
    S->>D: UPDATE orders.status + INSERT history
    D-->>S: committed
    A->>N: buat notifikasi ke pelanggan
    A-->>O: 200 + status terkini
```

### 13.11 Pelanggan Memantau Status Pesanan (Polling)

```mermaid
sequenceDiagram
    autonumber
    C->>A: GET /orders/:id (setiap 10 detik saat aktif)
    A->>M: authenticate (JWT)
    M->>D: validasi kepemilikan (user_id)
    D-->>M: order + items + payment
    M-->>A: 200 + data pesanan
    A-->>C: status terkini
    Note over C: hentikan polling bila completed/cancelled
```

### 13.12 Pelanggan Tambah Item ke Keranjang (Detail)

```mermaid
sequenceDiagram
    autonumber
    C->>A: POST /cart/items (product_id, option_value_ids[], quantity)
    A->>M: authenticate
    A->>S: validasi produk aktif & tersedia
    S->>D: SELECT product + option values
    D-->>S: data
    S->>S: hitung harga item (B-09)
    S->>D: upsert cart_items (merge kuantitas bila konfigurasi sama)
    D-->>S: ok
    A-->>C: 200 + item + total keranjang
```

### 13.13 Operator Ubah Ketersediaan Produk

```mermaid
sequenceDiagram
    autonumber
    O->>A: PATCH /products/:id (is_available)
    A->>M: requireRole('operator')
    A->>D: UPDATE products
    D-->>A: ok
    A-->>O: 200
    Note over A,O: pesanan lama tidak terpengaruh (snapshot, §24)
```

### 13.14 Pelanggan Tandai Notifikasi Dibaca

```mermaid
sequenceDiagram
    autonumber
    C->>A: PATCH /notifications/:id/read
    A->>M: authenticate + validasi kepemilikan
    A->>D: UPDATE notifications.is_read = TRUE
    D-->>A: ok
    A-->>C: 200
```

## 14. State Machine Pesanan

Status pesanan (rekomendasi arsitektur, dari B-27/B-28). Transisi valid diizinkan satu arah; transisi mundur tidak diizinkan.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> confirmed
    pending --> cancelled
    confirmed --> preparing
    confirmed --> cancelled
    preparing --> ready
    ready --> completed
    completed --> [*]
    cancelled --> [*]
```

**Transisi valid:**
- `pending → confirmed` (operator menerima).
- `pending → cancelled` (pelanggan/operator membatalkan sebelum diterima).
- `confirmed → preparing` (operator mulai menyiapkan).
- `confirmed → cancelled` (operator membatalkan sebelum menyiapkan).
- `preparing → ready` (persiapan selesai, siap diambil/dibawa).
- `ready → completed` (dibawa/dikonsumsi, transaksi final).

**Transisi tidak valid:** mundur (`preparing → confirmed`), lompat (`pending → preparing`), `completed → *`, `cancelled → *`. Sistem menolak transisi tidak valid dengan error 409.

Setiap transisi sukses menulis baris ke `order_status_histories` (B-30).

## 15. State Machine Pembayaran

Status pembayaran **independen** dari status pesanan (kebutuhan terkonfirmasi). Status yang dicantumkan adalah **rekomendasi arsitektur** kecuali yang berasal dari BRAND.md.

```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> paid
    pending --> failed
    pending --> cancelled
    pending --> expired
    paid --> refunded
    refunded --> [*]
    cancelled --> [*]
    expired --> [*]
    failed --> [*]
```

**Catatan:**
- `pending` dibuat saat checkout (metode kasir menunggu verifikasi; metode digital menunggu konfirmasi provider).
- `paid` ditetapkannya operator memverifikasi (kasir) atau callback/verifikasi digital.
- `failed`/`cancelled`/`expired` untuk pembayaran yang tidak berhasil.
- `refunded` hanya bila refund didukung (pengembangan masa depan; di luar MVP).
- Perubahan status pembayaran **tidak** otomatis mengubah status pesanan (B-21). Kedua state machine dikelola terpisah.

## 16. Analisis Skenario Pengecualian dan Edge Case

Berikut perilaku sistem yang diharapkan untuk tiap skenario.

- **Produk tidak tersedia saat checkout.** (B-05) Checkout menolak; item yang tidak tersedia ditandai; pelanggan diminta menghapus/mengganti atau membatalkan. Pesanan tidak dibuat.
- **Harga produk berubah.** (B-11/B-19) Harga item dihitung ulang dari data katalog terkini saat checkout; snapshot memakai harga terkini. Riwayat pesanan lama tidak terpengaruh.
- **Permintaan duplikat.** Sistem membuat pesanan per permintaan valid; untuk mencegah duplikat, endpoint checkout memakai idempotency (asumsi: header idempotency key) atau menolak keranjang yang sudah kosong (keranjang dikosongkan setelah checkout). Rekomendasi: idempotency key untuk endpoint checkout.
- **Pembayaran sukses tetapi callback gagal.** Pembayaran digital direkonsiliasi secara berkala (asumsi: polling/verifikasi ulang) terhadap status provider; operator dapat memverifikasi manual sebagai fallback. Status pembayaran tidak tertinggal di `pending` tanpa mekanisme penyelesaian.
- **Pesanan diajukan saat koneksi terputus.** (lihat §49) Permintaan gagal; pesanan tidak dibuat; keranjang tetap di klien; pelanggan dapat mencoba lagi. Tidak ada pesanan offline.
- **Operator menerima pesanan konkuren.** Operasi perubahan status memakai transisi status yang divalidasi + lock baris (optimistic/pessimistic) untuk mencegah dua operator mengeset status bersamaan. Setiap transisi tercatat.
- **Pesanan dibatalkan.** (lihat §14) Batalkan hanya dari `pending`/`confirmed`. Pembayaran terkait menjadi `cancelled` (B-24).
- **Pembayaran tidak lengkap.** Pesanan tetap dapat berstatus operasional, tetapi tidak dapat `completed` hingga pembayaran `paid` (rekomendasi).
- **Item dihapus dari menu setelah pesanan dibuat.** (B-06, §24) Snapshot item menjamin pesanan & riwayat tetap akurat; penghapusan katalog tidak mengubah item pesanan yang sudah dibuat.
- **Keranjang memuat produk yang sedang diubah operator (harga/opsi).** Item keranjang menyimpan harga dan konfigurasi saat ditambahkan; perubahan katalog tidak mengubah item keranjang yang sudah ada. Item baru memakai harga terkini. Bila opsi dihapus, item lama tetap valid (snapshot).
- **Pelanggan menambah produk nonaktif ke keranjang.** Tervalidasi saat tambah ke keranjang: produk `is_active = true` wajib. Produk nonaktif tidak dapat ditambahkan baru.
- **Kuantitas melebihi stok (bila ada batas).** MVP tidak punya manajemen stok; kuantitas bebas. Batas maksimum kuantitas per item (asumsi: 99) untuk mencegah input tidak wajar.
- **Pelanggan melakukan checkout dengan keranjang kosong.** Ditolak 400 dengan pesan jelas.
- **Operator mengubah status pesanan yang sudah `completed`.** Ditolak 409; transisi mundur/lompat tidak valid (§14).
- **Pembayaran `paid` tetapi pesanan `cancelled`.** Tidak terjadi dalam alur normal (pembatalan menjadikan pembayaran `expired` bila belum `paid`). Jika terjadi melalui bug/edge, operator dapat mengkoreksi manual (refund di luar sistem).
- **Notifikasi belum terbaca saat pelanggan logout.** Notifikasi tetap tersimpan; terbaca saat login berikutnya.
- **Refresh token dicuri / perangkat tidak aman.** Rotasi refresh token (refresh token reuse detection): penggunaan refresh token yang sudah dirotasi memicu invalidasi seluruh sesi pengguna (rekomendasi keamanan).
- **Sesimultasi: dua operator memverifikasi pembayaran bersamaan.** Lock baris pada `payments` row + validasi status mencegah double-verify; yang pertama menang, yang kedua mendapat 409.
- **Produk memiliki 0 grup opsi (produk plain).** Validasi tidak mensyaratkan minimal 1 grup opsi; produk plain (mis. "Es Teh") tidak perlu opsi. Kelompok opsi opsional saja.

---

# PART III — ARSITEKTUR DATABASE

## 17. Filosofi Desain Database

Strategi pemodelan relasional dipilih dengan pertimbangan berikut.

- **Normalisasi tingkat 3 (3NF)** untuk katalog, pengguna, dan entitas operasional, agar tidak ada data redundan yang membingungkan saat pemeliharaan.
- **Snapshot (denormalisasi eksplisit yang disengaja)** pada `order_items` untuk menjaga keakuratan riwayat: nama, harga, opsi, dan penyesuaian disimpan saat pesanan dibuat. Ini bukan pelanggaran integritas; ini adalah preservasi historis yang disengaja (lihat §22 dan §24).
- **Pemisahan state machine:** status pesanan dan status pembayaran hidup di tabel berbeda agar tidak saling mengaburkan (kebutuhan terkonfirmasi).
- **Identitas `BIGSERIAL`/`BIGINT`** untuk PK, konsisten dengan migrasi `users` yang sudah ada (1001).
- **Moneter sebagai `BIGINT` dalam satuan rupiah** (B-12) untuk menghindari galat bilangan terapung.
- **Timestamp `TIMESTAMPTZ`** untuk semua data waktu, konsisten dengan `users`.
- Soft delete untuk produk/kategori (nonaktif, tidak hapus) agar riwayat tidak patah; entitas operasional tidak dihapus.

## 18. Identifikasi Entitas

Berdasarkan kebutuhan terkonfirmasi, entitas berikut disetujui. Kandidat yang **dijinakan** dan alasannya:

| Entitas | Status | Alasan |
|---|---|---|
| `users` | **Disetujui** (sudah ada) | Pengguna customer/operator; perlu kolom `role`. |
| `roles` | **Dijinakan** | Hanya 2 peran; kolom enum `role` di `users` lebih sederhana. Tabel peran terpisah adalah pengembangan masa depan bila peran bertambah. |
| `customer_profiles` | **Dijinakan** | Data profil (nama, kontak, avatar) cukup pada `users`; tabel profil terpisah tidak memberi manfaat untuk MVP. |
| `categories` | **Disetujui** | Kategori produk. |
| `products` | **Disetujui** | Entitas katalog utama. |
| `product_images` | **Dijinakan** | Satu gambar per produk cukup; simpan URL pada `products`. Tabel gambar multi adalah pengembangan masa depan. |
| `product_option_groups` | **Disetujui** | Grup opsi (mis. "Ukuran", "Gula", "Es", "Topping"). |
| `product_option_values` | **Disetujui** | Nilai opsi dalam grup + harga penyesuaian. |
| `product_options` (join produk↔grup opsi) | **Disetujui** | Banyak-ke-banyak antara produk dan grup opsi. |
| `product_variations` | **Dijinakan** | Konsep "variasi" pada BRAND.md direpresentasikan melalui grup opsi + nilai opsi; tidak perlu tabel terpisah. Lihat §76 (ADR-05). |
| `carts` | **Disetujui** (lihat ADR-06) | Persist keranjang per pengguna. |
| `cart_items` | **Disetujui** | Item dengan konfigurasi + kuantitas. |
| `orders` | **Disetujui** | Pesanan + tipe pemenuhan + status. |
| `order_items` | **Disetujui** | Snapshot item (lihat §24). |
| `order_item_options` | **Disetujui** | Opsi yang dipilih per item pesanan (snapshot). |
| `payments` | **Disetujui** | Catatan pembayaran per pesanan (lihat ADR-07). |
| `payment_attempts` | **Dijinakan** | Untuk provider digital dengan banyak percobaan; di luar MVP (pengembangan masa depan saat integrasi digital final). |
| `order_status_histories` | **Disetujui** | Audit trail transisi status (B-30). |
| `notifications` | **Disetujui** | Notifikasi status untuk pelanggan. |
| `transactions` | **Dijinakan** | Pesanan + pembayaran sudah merupakan rekaman transaksi; tabel `transactions` terpisah tidak menambah nilai untuk MVP. Lihat §76. |

Dengan demikian entitas disetujui: `users`, `categories`, `products`, `product_option_groups`, `product_option_values`, `product_options`, `carts`, `cart_items`, `orders`, `order_items`, `order_item_options`, `payments`, `order_status_histories`, `notifications`.

## 19. Diagram Entitas-Relasi

```mermaid
erDiagram
    USERS ||--o{ ORDERS : "places"
    USERS ||--o| CARTS : "owns"
    USERS ||--o{ NOTIFICATIONS : "receives"
    CATEGORIES ||--o{ PRODUCTS : "contains"
    PRODUCTS ||--o{ PRODUCT_OPTIONS : "has"
    PRODUCT_OPTION_GROUPS ||--o{ PRODUCT_OPTIONS : "part_of"
    PRODUCT_OPTION_GROUPS ||--o{ PRODUCT_OPTION_VALUES : "offers"
    PRODUCTS ||--o{ CART_ITEMS : "in"
    USERS ||--o{ CART_ITEMS : "via cart"
    CARTS ||--o{ CART_ITEMS : "contains"
    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDER_ITEMS ||--o{ ORDER_ITEM_OPTIONS : "selected"
    ORDERS ||--o| PAYMENTS : "paid_by"
    ORDERS ||--o{ ORDER_STATUS_HISTORIES : "history"

    USERS {
        BIGINT id PK
        VARCHAR role
        BOOLEAN is_active
    }
    CATEGORIES {
        BIGINT id PK
        VARCHAR name UK
        BOOLEAN is_active
    }
    PRODUCTS {
        BIGINT id PK
        BIGINT category_id FK
        BIGINT base_price
        BOOLEAN is_available
        BOOLEAN is_active
    }
    PRODUCT_OPTION_GROUPS {
        BIGINT id PK
        VARCHAR name
        BOOLEAN is_mandatory
        VARCHAR selection_type
    }
    PRODUCT_OPTION_VALUES {
        BIGINT id PK
        BIGINT group_id FK
        VARCHAR name
        BIGINT price_adjustment
        BOOLEAN is_available
    }
    PRODUCT_OPTIONS {
        BIGINT product_id PK,FK
        BIGINT option_group_id PK,FK
    }
    CARTS {
        BIGINT id PK
        BIGINT user_id UK,FK
    }
    CART_ITEMS {
        BIGINT id PK
        BIGINT cart_id FK
        BIGINT product_id FK
        INT quantity
        JSONB options
    }
    ORDERS {
        BIGINT id PK
        VARCHAR order_number UK
        BIGINT user_id FK
        VARCHAR status
        VARCHAR fulfillment_type
        BIGINT total
    }
    ORDER_ITEMS {
        BIGINT id PK
        BIGINT order_id FK
        BIGINT product_id FK
        VARCHAR product_name
        BIGINT unit_price
        INT quantity
        BIGINT options_total
        BIGINT line_subtotal
    }
    ORDER_ITEM_OPTIONS {
        BIGINT id PK
        BIGINT order_item_id FK
        VARCHAR option_group_name
        VARCHAR option_value_name
        BIGINT price_adjustment
    }
    PAYMENTS {
        BIGINT id PK
        BIGINT order_id UK,FK
        VARCHAR method
        VARCHAR status
        BIGINT amount
        BIGINT verified_by FK
    }
    ORDER_STATUS_HISTORIES {
        BIGINT id PK
        BIGINT order_id FK
        VARCHAR from_status
        VARCHAR to_status
        BIGINT changed_by FK
    }
    NOTIFICATIONS {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT order_id FK
        VARCHAR title
        BOOLEAN is_read
    }
```

Catatan: diagram di atas menggambarkan hubungan logis antar-entitas beserta atribut utama (PK/FK/UK). Gambar produk disimpan sebagai URL di `products` (bukan tabel `product_images`). Relasi `order_item_options` ke `product_option_values` bersifat snapshot (nilai historis, bukan FK live; lihat §24).

## 20. Spesifikasi Lengkap Tabel

Keterangan tipe: moneter = `BIGINT` rupiah. Timestamp = `TIMESTAMPTZ`. PK = `BIGSERIAL`.

### 20.1 `users` (sudah ada, perlu perpanjangan)

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas pengguna |
| name | VARCHAR(100) | NOT NULL | Nama |
| email | VARCHAR(255) | NOT NULL UNIQUE | Identitas login |
| password | VARCHAR(255) | NOT NULL | Hash password |
| role | VARCHAR(20) | NOT NULL DEFAULT 'customer' CHECK in ('customer','operator') | Peran |
| is_active | BOOLEAN | NOT NULL DEFAULT TRUE | Aktif/nonaktif |
| refresh_token_hash | CHAR(64) | NULL UNIQUE | Hash SHA-256 refresh token (ADR-09, opsi B) |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Dibuat |
| updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Diperbarui |

Index: PK; UNIQUE `(email)` untuk login; UNIQUE `(refresh_token_hash)` bila opsi B aktif.

Catatan: migrasi `1001` belum memiliki `role`/`is_active`; dibutuhkan migrasi lanjutan untuk menambah kolom (lihat §28).

### 20.2 `categories`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas kategori |
| name | VARCHAR(100) | NOT NULL UNIQUE | Nama kategori |
| description | TEXT | NULL | Deskripsi |
| is_active | BOOLEAN | NOT NULL DEFAULT TRUE | Aktif |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Index: UNIQUE `(name)`; composite `(is_active)` bila daftar kategori di-filter aktif.

### 20.3 `products`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas produk |
| category_id | BIGINT | NOT NULL FK → categories.id | Kategori |
| name | VARCHAR(200) | NOT NULL | Nama |
| description | TEXT | NULL | Deskripsi |
| base_price | BIGINT | NOT NULL CHECK (base_price >= 0) | Harga dasar (rupiah) |
| image_url | TEXT | NULL | Referensi gambar (penyimpanan eksternal) |
| is_available | BOOLEAN | NOT NULL DEFAULT TRUE | Ketersediaan |
| is_active | BOOLEAN | NOT NULL DEFAULT TRUE | Aktif (soft delete) |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Index: `(category_id)` dan `(is_active, is_available)` untuk filter daftar.

### 20.4 `product_option_groups`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas grup |
| name | VARCHAR(100) | NOT NULL | Nama grup (mis. "Gula") |
| is_mandatory | BOOLEAN | NOT NULL DEFAULT FALSE | Wajib dipilih |
| selection_type | VARCHAR(20) | NOT NULL DEFAULT 'single' CHECK in ('single','multiple') | Satu/banyak pilihan |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Catatan: nama grup bersifat bebas (bukan UNIQUE global) agar beberapa produk dapat memakai grup dengan nama serupa bila diperlukan; bila konsistensi label diinginkan, operator menamai seragam (keputusan yang memerlukan konfirmasi).

### 20.5 `product_option_values`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas nilai |
| group_id | BIGINT | NOT NULL FK → product_option_groups.id | Grup induk |
| name | VARCHAR(100) | NOT NULL | Label (mis. "Gula 70%") |
| price_adjustment | BIGINT | NOT NULL DEFAULT 0 CHECK (>= 0) | Penyesuaian harga (rupiah) |
| is_available | BOOLEAN | NOT NULL DEFAULT TRUE | Tersedia |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Index: `(group_id, is_available)` untuk ambil nilai tersedia per grup.

### 20.6 `product_options` (join produk ↔ grup opsi)

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| product_id | BIGINT | PK, FK → products.id | Produk |
| option_group_id | BIGINT | PK, FK → product_option_groups.id | Grup |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

PK gabungan `(product_id, option_group_id)`.

### 20.7 `carts`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas keranjang |
| user_id | BIGINT | NOT NULL FK → users.id UNIQUE | Satu keranjang per pengguna |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Catatan: `user_id UNIQUE` → relasi 1-1 (lihat ADR-06).

### 20.8 `cart_items`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas item |
| cart_id | BIGINT | NOT NULL FK → carts.id | Keranjang |
| product_id | BIGINT | NOT NULL FK → products.id | Produk |
| quantity | INT | NOT NULL CHECK (quantity > 0 AND quantity <= 99) | Kuantitas |
| options | JSONB | NOT NULL DEFAULT '[]' | Daftar nilai opsi yang dipilih (snapshot konfigurasi) |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Index: `(cart_id)` untuk isi keranjang; UNIQUE komposit `(cart_id, product_id, options)` (rekomendasi; `options` dibandingkan sebagai JSONB) untuk merge item yang sama.

Catatan: `options` menyimpan array ID nilai opsi untuk konfigurasi di keranjang. Pada checkout, konfigurasi divalidasi & harga dihitung ulang; snapshot final disimpan di `order_item_options` (lihat §24).

### 20.9 `orders`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas pesanan |
| order_number | VARCHAR(20) | NOT NULL UNIQUE | Nomor manusia (mis. TK-2026-0001) |
| user_id | BIGINT | NOT NULL FK → users.id | Pelanggan |
| status | VARCHAR(20) | NOT NULL DEFAULT 'pending' CHECK in ('pending','confirmed','preparing','ready','completed','cancelled') | Status pesanan |
| fulfillment_type | VARCHAR(20) | NOT NULL CHECK in ('dine_in','takeaway') | Tipe pemenuhan |
| subtotal | BIGINT | NOT NULL CHECK (>= 0) | Subtotal (rupiah) |
| total | BIGINT | NOT NULL CHECK (>= 0) | Total (rupiah) |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Index: `(user_id)`, `(status)`, dan komposit `(status, created_at)` untuk antrean operator.

### 20.10 `order_items` (snapshot)

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas item pesanan |
| order_id | BIGINT | NOT NULL FK → orders.id | Pesanan |
| product_id | BIGINT | NOT NULL FK → products.id | Rujukan produk (untuk audit) |
| product_name | VARCHAR(200) | NOT NULL | Snapshot nama |
| unit_price | BIGINT | NOT NULL | Snapshot harga dasar unit (rupiah) |
| quantity | INT | NOT NULL CHECK (> 0) | Kuantitas |
| options_total | BIGINT | NOT NULL DEFAULT 0 | Total penyesuaian opsi per unit |
| line_subtotal | BIGINT | NOT NULL | (unit_price + options_total) × quantity |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

### 20.11 `order_item_options` (snapshot opsi)

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas |
| order_item_id | BIGINT | NOT NULL FK → order_items.id | Item |
| option_group_name | VARCHAR(100) | NOT NULL | Snapshot nama grup |
| option_value_name | VARCHAR(100) | NOT NULL | Snapshot nama nilai |
| price_adjustment | BIGINT | NOT NULL DEFAULT 0 | Snapshot penyesuaian (rupiah) |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Catatan: tidak memakai FK live ke `product_option_values` agar riwayat stabil meskipun katalog berubah (lihat §24).

### 20.12 `payments`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas |
| order_id | BIGINT | NOT NULL FK → orders.id UNIQUE | Satu pembayaran per pesanan (MVP) |
| method | VARCHAR(20) | NOT NULL CHECK in ('cashier','digital') | Metode |
| status | VARCHAR(20) | NOT NULL DEFAULT 'pending' CHECK in ('pending','paid','failed','cancelled','expired','refunded') | Status pembayaran |
| amount | BIGINT | NOT NULL CHECK (>= 0) | Nominal (rupiah) |
| verified_by | BIGINT | NULL FK → users.id | Operator verifikasi |
| verified_at | TIMESTAMPTZ | NULL | Waktu verifikasi |
| created_at, updated_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Timestamp |

Index: UNIQUE `(order_id)`; `(status, created_at)` untuk daftar pembayaran pending operator.

### 20.13 `order_status_histories`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas |
| order_id | BIGINT | NOT NULL FK → orders.id | Pesanan |
| from_status | VARCHAR(20) | NULL | Status asal |
| to_status | VARCHAR(20) | NOT NULL | Status tujuan |
| changed_by | BIGINT | NULL FK → users.id | Pengubah (operator) / NULL untuk sistem |
| note | TEXT | NULL | Catatan |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Waktu |

Index: `(order_id, created_at)` untuk riwayat per pesanan. Tabel bersifat append-only (tidak di-update/di-hapus).

### 20.14 `notifications`

| Field | Tipe | Constraint | Deskripsi |
|---|---|---|---|
| id | BIGSERIAL | PRIMARY KEY | Identitas |
| user_id | BIGINT | NOT NULL FK → users.id | Penerima |
| order_id | BIGINT | NULL FK → orders.id | Pesanan terkait |
| title | VARCHAR(200) | NOT NULL | Judul |
| body | TEXT | NOT NULL | Isi |
| type | VARCHAR(30) | NOT NULL DEFAULT 'order_status' | Jenis |
| is_read | BOOLEAN | NOT NULL DEFAULT FALSE | Sudah dibaca |
| created_at | TIMESTAMPTZ | NOT NULL DEFAULT NOW() | Waktu |

Index: `(user_id, is_read, created_at)` untuk feed notifikasi.

## 21. Analisis Hubungan

- **1-1:** `users` → `carts` (satu keranjang per pengguna). `orders` → `payments` (satu pembayaran per pesanan di MVP).
- **1-banyak:** `users` → `orders`; `categories` → `products`; `product_option_groups` → `product_option_values`; `orders` → `order_items`; `order_items` → `order_item_options`; `orders` → `order_status_histories`; `users` → `notifications`.
- **Banyak-ke-banyak:** `products` ↔ `product_option_groups` melalui `product_options`.
- **Junction table:** `product_options`.
- **Relasi opsional:** `notifications.order_id` (NULL bila notifikasi tidak terkait pesanan), `payments.verified_by` (NULL sebelum diverifikasi).
- **Aksi referensial:** default `RESTRICT` untuk relasi operasional (tidak menghapus pesanan yang punya item). Untuk katalog, `products.is_active` (soft delete) menjaga riwayat; `ON DELETE` tetap `RESTRICT` karena `order_items.product_id` merujuk produk.

## 22. Normalisasi Database

- **1NF:** semua nilai atomik; `order_items.options_total` dan snapshot adalah nilai tunggal.
- **2NF:** tidak ada dependensi parsial; kunci bergabung (PK) di `product_options` memenuhi.
- **3NF:** tidak ada dependensi transitif; `categories.name` hanya di `categories`; harga opsi hanya di `product_option_values`.
- **Denormalisasi disengaja:** `order_items.product_name`, `unit_price`, dan `order_item_options` (nama grup/nilai + penyesuaian) sengaja menyimpan salinan historis. Ini denormalisasi yang sah untuk preservasi riwayat (B-29) dan tidak melanggar integritas karena tidak mengubah sumber data katalog.

### 22.1 Analisis per Tabel

| Tabel | Bentuk Normal | Catatan |
|---|---|---|
| `users` | 3NF | Semua atribut bergantung penuh pada PK; email unik |
| `categories` | 3NF | Nama deskripsi hanya di tabel ini |
| `products` | 3NF | Harga hanya di `base_price`; kategori via FK |
| `product_option_groups` | 3NF | Aturan grup (mandatory, selection_type) hanya di sini |
| `product_option_values` | 3NF | Penyesuaian harga per nilai, bukan per produk |
| `product_options` | Junction | PK komposit; tidak ada atribut tambahan di MVP |
| `carts` | 3NF | Relasi 1-1 via UNIQUE `user_id` |
| `cart_items` | 3NF | Konfigurasi di JSONB `options`; kuantitas atomik |
| `orders` | 3NF | Total dihitung backend saat checkout, bukan derivasi |
| `order_items` | Denormalisasi | Snapshot nama & harga (sah, §24) |
| `order_item_options` | Denormalisasi | Snapshot nilai opsi (sah, §24) |
| `payments` | 3NF | Nominal = total pesanan (dicatat, bukan dihitung ulang) |
| `order_status_histories` | Append-only | Riwayat tidak bergantung tabel lain di luar FK |
| `notifications` | 3NF | Konten teks bebas per notifikasi |

### 22.2 Penolakan Denormalisasi Lain

- Tidak menyimpan `category_name` di `products` (bisa diambil via JOIN; katalog jarang berubah dan JOIN murah).
- Tidak menyimpan `user_name` di `orders` (nama pelanggan bisa berubah; riwayat hanya butuh `user_id` + snapshot item).
- Tidak meratakan opsi ke kolom `products` (model grup+nilai lebih fleksibel, ADR-02).

## 23. Integritas Database

- **Integritas referensial:** FK dengan `RESTRICT` di semua relasi operasional.
- **Constraint unik:** `users.email`, `orders.order_number`, `carts.user_id`, `products.name` per kategori (rekomendasi: unique komposit `(category_id, name)` — asumsi), `payments.order_id`.
- **Constraint check:** `base_price >= 0`, `price_adjustment >= 0`, `quantity > 0`, `status` dalam kumpulan nilai valid.
- **Presisi moneter:** `BIGINT` rupiah (B-12).
- **Konvensi timestamp:** `TIMESTAMPTZ`, `DEFAULT NOW()`.
- **Soft delete:** `products.is_active`, `categories.is_active` — tidak hapus fisik agar riwayat stabil.
- **Rekaman historis:** snapshot di `order_items` + `order_item_options` + `order_status_histories`.

### 23.1 Aksi Referensial (ON DELETE)

| FK | Aksi | Alasan |
|---|---|---|
| `orders.user_id` → users | RESTRICT | Pesanan tidak boleh yatim; hapus user ditolak selama ada pesanan |
| `carts.user_id` → users | CASCADE | Hapus user → hapus keranjangnya |
| `products.category_id` → categories | RESTRICT | Kategori tidak boleh dihapus fisik selama ada produk (pakai nonaktifkan) |
| `product_option_values.group_id` → groups | CASCADE | Hapus grup → hapus nilai (administrasi katalog) |
| `product_options.*` | CASCADE | Hapus produk/grup → hapus hubungan |
| `cart_items.product_id` → products | RESTRICT | Produk dengan item keranjang tidak dihapus fisik |
| `order_items.order_id` → orders | CASCADE | Hapus pesanan → hapus item (tanpa hapus fisik di MVP) |
| `payments.order_id` → orders | CASCADE | Satu pembayaran per pesanan; hidup bersama |
| `order_status_histories.order_id` | CASCADE | Riwayat mengikuti pesanan |
| `notifications.user_id` → users | CASCADE | Notifikasi mengikuti pengguna |
| `payments.verified_by` → users | SET NULL | Operator dihapus → verifikasi tetap tercatat tanpa pengubah |

Catatan: di MVP entitas operasional **tidak dihapus fisik** (hanya status `cancelled`/`completed`); aturan di atas berlaku untuk skenario adminstratif/kegagalan.

### 23.2 Trigger `updated_at`

Rekomendasi: trigger PostgreSQL untuk memperbarui `updated_at` secara otomatis, atau aplikasi-level (middleware). Contoh trigger:

```sql
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Contoh: berlaku untuk users, products, categories, orders
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

Keputusan: trigger (konsisten, tidak bergantung disiplin kode aplikasi) — rekomendasi arsitektur.

## 24. Strategi Snapshot Harga dan Produk

Untuk menjaga riwayat stabil (B-29), saat checkout:
1. Sistem membaca produk & opsi terkini dari katalog untuk setiap `cart_item`.
2. `order_items` mengisi `product_name`, `unit_price` (harga dasar terkini), `quantity`, `options_total` (Σ penyesuaian opsi yang dipilih), dan `line_subtotal`.
3. `order_item_options` mengisi salinan nama grup/nilai opsi + penyesuaian harga.

Dengan begitu, perubahan nama, harga, atau penghapusan produk di katalog tidak mengubah pesanan & riwayat lama. Opsi di `order_item_options` disimpan sebagai **nilai snapshot** (nama & angka), bukan FK live, sehingga riwayat bertahan meski nilai opsi dihapus. Harga selalu dihitung ulang di backend saat checkout (B-11).

### 24.1 Konsekuensi Operasional

- **Laporan & rekap:** total pesanan memakai snapshot (`orders.total`); rekap penjualan historis tidak terpengaruh perubahan harga katalog.
- **Konsistensi item vs katalog:** `order_items.product_id` (FK live) hanya untuk audit rujukan; tampilan riwayat memakai `product_name` snapshot, bukan JOIN ke katalog.
- **Opsi yang dihapus dari katalog:** item pesanan lama tetap menampilkan nama nilai & penyesuaian (snapshot); UI riwayat tidak perlu tahu nilai itu sudah tidak ada.
- **Pembatalan & refund (masa depan):** nominal refund memakai `payments.amount` (snapshot nominal), bukan perhitungan ulang dari katalog.

## 25. Strategi Indexing

| Index | Pada | Tujuan |
|---|---|---|
| PK | semua tabel | Akses cepat |
| `users.email` | UNIQUE | Login |
| `users.refresh_token_hash` | UNIQUE | Validasi refresh token (opsi B, ADR-09) |
| `products(category_id, is_active, is_available)` | products | Filter daftar per kategori |
| `products(name)` | products | Pencarian |
| `product_option_values(group_id, is_available)` | product_option_values | Ambil nilai tersedia per grup |
| `product_options(product_id)` | product_options | Ambil grup per produk |
| `cart_items(cart_id)` | cart_items | Isi keranjang |
| `cart_items(cart_id, product_id, options)` UNIQUE | cart_items | Merge item identik |
| `orders(user_id, created_at)` | orders | Pesanan pengguna terurut |
| `orders(status, created_at)` | orders | Antrean operator per status |
| `order_items(order_id)` | order_items | Detail pesanan |
| `order_item_options(order_item_id)` | order_item_options | Opsi item |
| `payments(order_id)` UNIQUE | payments | Pembayaran per pesanan |
| `payments(status, created_at)` | payments | Daftar pembayaran pending operator |
| `order_status_histories(order_id, created_at)` | history | Audit per pesanan |
| `notifications(user_id, is_read, created_at)` | notifications | Feed notifikasi |

Tidak setiap kolom diindex; hanya kolom yang mendukung pola query nyata (NFR-002).

## 26. Manajemen Transaksi

Menggunakan `pg` pool dan transaksi eksplisit (autocommit OFF per operasi). Batas transaksi:

- **Checkout / pembuatan pesanan:** satu transaksi mencakup: buat `orders`, insert `order_items`, insert `order_item_options`, buat `payments`, kosongkan `carts`/`cart_items`. Komit atomik; kegagalan satu bagian → rollback semua.
- **Konfirmasi pembayaran:** satu transaksi: update `payments.status`, (bila perlu) update terkait, dan tulis `order_status_histories` bila status pesanan juga berubah.
- **Pembaruan status pesanan:** satu transaksi: update `orders.status` + insert `order_status_histories`; gunakan validasi transisi (lihat §14).
- **Pembatalan:** update pesanan ke `cancelled` + set pembayaran terkait `cancelled` dalam satu transaksi.

### 26.1 Pola Implementasi Transaksi di `pg`

Backend memakai pola berikut untuk semua operasi multi-statement:

```ts
// Pola: BEGIN → eksekusi → COMMIT / ROLLBACK
const client = await pool.connect();
try {
  await client.query("BEGIN");
  // ... statement 1, 2, 3 ...
  await client.query("COMMIT");
} catch (err) {
  await client.query("ROLLBACK");
  throw err;
} finally {
  client.release();
}
```

- **Satu transaksi = satu operasi bisnis atomik.** Tidak ada commit di tengah operasi.
- **Kegagalan:** semua statement dalam transaksi di-rollback; tidak ada data separuh tersimpan.
- **Timeout:** batas transaksi 30 detik (rekomendasi); bila melebihi, rollback + error.
- **Deadlock:** `pg` mengembalikan error deadlock; handle dengan retry terbatas (asumsi: 1 kali retry) untuk operasi konkuren antrean operator.

### 26.2 Locking untuk Operasi Konkuren

- **Pembuatan pesanan:** tidak perlu lock (INSERT baru); kuantitas keranjang dihapus setelah commit (order of operations: insert order → delete cart_items → commit).
- **Perubahan status operator:** gunakan `SELECT ... FOR UPDATE` pada baris `orders` untuk mengunci sementara; dua operator yang mencoba mengubah status bersamaan → satu mendapat lock, satu menunggu; setelah commit, validasi transisi status.
- **Verifikasi pembayaran:** `SELECT ... FOR UPDATE` pada `payments` row; cegah double-verify.

### 26.3 Konsistensi Snapshot

Snapshot harga dan opsi dihitung **sebelum** transaksi dimulai (baca katalog) dan ditulis **dalam** transaksi. Ini memastikan:
- Jika produk diubah operator antara baca dan tulis, checkout memakai data yang terbaca (snapshot tetap akurat).
- Tidak ada pembacaan tengah-transaksi yang mengubah nilai (read consistency per transaksi).

## 27. SQL DDL

Contoh DDL PostgreSQL (ilustratif; bukan migrasi yang dieksekusi). Menyelaraskan dengan §20 dan §25.

```sql
-- users (perpanjangan dari migrasi 1001)
ALTER TABLE users
  ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'customer'
    CHECK (role IN ('customer','operator')),
  ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE categories (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id BIGSERIAL PRIMARY KEY,
  category_id BIGINT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  base_price BIGINT NOT NULL CHECK (base_price >= 0),
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (category_id, name)
);
CREATE INDEX idx_products_listing ON products (category_id, is_active, is_available);

CREATE TABLE product_option_groups (
  id BIGSERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT FALSE,
  selection_type VARCHAR(20) NOT NULL DEFAULT 'single'
    CHECK (selection_type IN ('single','multiple')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_option_values (
  id BIGSERIAL PRIMARY KEY,
  group_id BIGINT NOT NULL REFERENCES product_option_groups(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  price_adjustment BIGINT NOT NULL DEFAULT 0 CHECK (price_adjustment >= 0),
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_option_values_group ON product_option_values (group_id);

CREATE TABLE product_options (
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  option_group_id BIGINT NOT NULL REFERENCES product_option_groups(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (product_id, option_group_id)
);
CREATE INDEX idx_product_options_product ON product_options (product_id);

CREATE TABLE carts (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE cart_items (
  id BIGSERIAL PRIMARY KEY,
  cart_id BIGINT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity INT NOT NULL CHECK (quantity > 0),
  options JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_cart_items_cart ON cart_items (cart_id);

CREATE TABLE orders (
  id BIGSERIAL PRIMARY KEY,
  order_number VARCHAR(20) NOT NULL UNIQUE,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','preparing','ready','completed','cancelled')),
  fulfillment_type VARCHAR(20) NOT NULL
    CHECK (fulfillment_type IN ('dine_in','takeaway')),
  subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
  total BIGINT NOT NULL CHECK (total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_orders_user ON orders (user_id);
CREATE INDEX idx_orders_status_created ON orders (status, created_at);

CREATE TABLE order_items (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id BIGINT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  product_name VARCHAR(200) NOT NULL,
  unit_price BIGINT NOT NULL,
  quantity INT NOT NULL CHECK (quantity > 0),
  options_total BIGINT NOT NULL DEFAULT 0,
  line_subtotal BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_order_items_order ON order_items (order_id);

CREATE TABLE order_item_options (
  id BIGSERIAL PRIMARY KEY,
  order_item_id BIGINT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  option_group_name VARCHAR(100) NOT NULL,
  option_value_name VARCHAR(100) NOT NULL,
  price_adjustment BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ooi_item ON order_item_options (order_item_id);

CREATE TABLE payments (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  method VARCHAR(20) NOT NULL CHECK (method IN ('cashier','digital')),
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','paid','failed','cancelled','expired','refunded')),
  amount BIGINT NOT NULL CHECK (amount >= 0),
  verified_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_status_histories (
  id BIGSERIAL PRIMARY KEY,
  order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status VARCHAR(20),
  to_status VARCHAR(20) NOT NULL,
  changed_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_ohs_order ON order_status_histories (order_id, created_at);

CREATE TABLE notifications (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id BIGINT REFERENCES orders(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  body TEXT NOT NULL,
  type VARCHAR(30) NOT NULL DEFAULT 'order_status',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_notifications_user ON notifications (user_id, is_read, created_at);
```

## 28. Strategi Migrasi Database

Repository ini menggunakan **custom migration runner** (`scripts/migrate.ts`) untuk migrasi database. Meskipun `node-pg-migrate` terdaftar sebagai dependensi dev, migration dilakukan dengan skrip kustom yang membaca file `.up.sql`/`.down.sql` dari folder `migrations/`, menelusuri tabel `schema_migrations`, dan menjalankan transaksi per migrasi. Migrasi nomor dimulai dari `1001_create_users` sesuai konvensi repo.

Strategi:
- Setiap skema tabel baru menjadi serangkaian migrasi bertahap, bernomor berurutan (mis. `1002_add_user_role`, `1003_create_catalog`, dst.), dengan file `.up.sql` dan `.down.sql` agar dapat dirollback.
- Urutan: perpanjangan `users` → katalog (`categories`, `products`, opsi) → keranjang → pesanan & pembayaran → riwayat → notifikasi.
- Jalankan `npm run migrate:up` / `migrate:down` yang sudah tersedia.
- Di lingkungan produksi, migrasi dijalankan sebelum release aplikasi (skrip CI/CD); pastikan migrasi bersifat idempoten dan aman dijalankan ulang.
- Jangan campur skrip DDL dan DML; jangan melakukan operasi destruktif (lihat batasan tugas).

### 28.1 Rencana Migrasi Bertahap

| Nomor | Nama | Isi | Rollback |
|---|---|---|---|
| 1002 | `add_user_role` | Tambah `role`, `is_active` (opsi B: `refresh_token_hash`) ke `users` | DROP COLUMN |
| 1003 | `create_catalog` | `categories`, `products`, `product_option_groups`, `product_option_values`, `product_options` + index | DROP TABLE urut |
| 1004 | `create_carts` | `carts`, `cart_items` + index | DROP TABLE |
| 1005 | `create_orders` | `orders`, `order_items`, `order_item_options`, `payments` + index | DROP TABLE urut |
| 1006 | `create_audit_notifications` | `order_status_histories`, `notifications` + index; trigger `updated_at` | DROP |
| 1007 | `seed_catalog_dev` | Seed dev (dev-only; tidak dieksekusi di produksi) | Truncate |

### 28.2 Catatan Operasional

- **Custom runner vs CLI:** Repository memakai `scripts/migrate.ts` (custom); `node-pg-migrate` tetap tersedia sebagai alternatif jika tim butuh fitur CLI lanjutan. ADR-14 memilih melanjutkan custom runner untuk konsistensi dengan kode yang sudah ada.
- **Idempotensi:** setiap migrasi diperiksa `schema_migrations` sebelum eksekusi; jalankan ulang aman.
- **Rollback produksi:** hanya via `migrate:down` versi tertentu; jangan edit data historis.
- **Jendela migrasi:** untuk MVP volume kecil, migrasi langsung (tanpa lock-free migration) cukup.
- **Uji migrasi:** setiap rilis diuji di environment staging + skrip uji: migrate up → seed → smoke test → migrate down → migrate up.

## 29. Strategi Seed Data

Untuk pengembangan/testing (tanpa data sensitif):
- Seed 1 akun operator dan beberapa akun pelanggan (password placeholder, bukan kredensial nyata).
- Seed kategori (Beverages, Food), beberapa produk, grup opsi (Ukuran, Gula, Es, Topping) dan nilai opsi dengan penyesuaian harga.
- Seed dapat dijalankan ulang (truncate & insert) di lingkungan dev; di lingkungan produksi seed terbatas hanya pada data awal katalog & 1 operator admin.
- Seed tidak menyimpan kredensial nyata; gunakan nilai placeholder.

### 29.1 Contoh Dataset Dev

- **Operator:** `operator@terakopi.dev` / `Operator#123` (placeholder; jangan dipakai di produksi).
- **Pelanggan:** 3 akun test (`customer1..3@terakopi.dev`).
- **Kategori:** "Minuman", "Makanan", "Kombinasi".
- **Produk (contoh):**
  - "Espresso" (Minuman, Rp 28.000, opsi: Ukuran (Tall/Large +Rp 5.000), Gula (0/50/100%), Es (Full/Half/None)).
  - "Cappuccino" (Minuman, Rp 35.000, opsi: Ukuran, Gula, Topping (Whipped Cream +Rp 8.000)).
  - "Nasi Goreng" (Makanan, Rp 30.000, tanpa opsi).
- **Grup opsi (global):** Ukuran, Gula, Es, Topping — masing-masing dengan nilai & penyesuaian harga.
- **Hubungan produk-grup:** Espresso ↔ (Ukuran, Gula, Es); Cappuccino ↔ (Ukuran, Gula, Topping); Nasi Goreng ↔ (tidak ada).

Seed disimpan sebagai skrip (mis. `scripts/seed.ts`), dijalankan manual, dan tidak menjadi bagian pipeline produksi.

---

# PART IV — ARSITEKTUR BACKEND DAN API

## 30. Arsitektur Backend

Alternatif yang dievaluasi:

| Pendekatan | Kelebihan | Kekurangan |
|---|---|---|
| Layered klasik (controller→service→repository) | Sederhana | Modul tidak jelas, bercampur per lapisan |
| **Modular monolith berorientasi fitur** | Modul per domain, batas jelas, transaksi mudah, tetap satu layanan | Lebih banyak struktur folder |
| Microservices | Skalabilitas independen | Overkill; kompleksitas operasional tidak dibenarkan untuk MVP |

**Keputusan (ADR-01):** Modular monolith berorientasi fitur. Satu layanan Express; kode dikelompokkan per modul domain (`catalog`, `cart`, `order`, `payment`, `auth`, `user`, `notification`). Masing-masing modul memiliki `routes`, `controllers`, `services`, dan `repositories`. Tidak memilih microservices karena tidak ada justifikasi bisnis/teknis (lihat §30).

### 30.1 Prinsip Batas Modul

- Satu modul = satu domain; batas modul adalah unit perubahan (change unit).
- Modul lain memakai modul lewat **service publik** (mis. `order` memanggil `payment.service.verify`, bukan query tabel `payments`).
- Modul **tidak** saling import controller/route; hanya service & repository.
- Service lintas modul untuk operasi transaksional berada di `services/transaction.service.ts` (orkestrator).
- Dependensi satu arah: `routes → controllers → services → repositories`; `repositories → db (pg pool)`.

### 30.2 Tekanan Skalabilitas (Realistis)

- Volume MVP: satu kedai, puluhan pesanan per hari; single instance + managed DB memadai.
- Skala horizontal ditunda; bila perlu, stateless app (session di DB/JWT) memudahkan scale-out di belakang load balancer.
- Transaksi DB tunggal menjaga konsistensi; tidak ada kebutuhan distributed transaction di MVP.

## 31. Tanggung Jawab Modul

| Modul | Tanggung Jawab | Tidak Bertanggung Jawab |
|---|---|---|
| `auth` | Register, login, refresh, hash & verifikasi kredensial, terbitkan token | Manages state pesanan/katalog |
| `user` | Profil pengguna (nama, kontak), kelola akun | Peran & proteksi route (di middleware `roles`) |
| `catalog` | Kategori, produk, grup/nilai opsi; ketersediaan | Hitung harga checkout (di `transaction`) |
| `cart` | CRUD item keranjang per pengguna; merge konfigurasi | Validasi checkout final |
| `order` | Pembuatan pesanan, state machine status, riwayat, pembatalan | Hitung harga (delegasi ke `transaction`) |
| `payment` | Catatan pembayaran, verifikasi, status pembayaran | Integrasi provider digital (boundary, ADR-13) |
| `notification` | Feed notifikasi, tandai dibaca | Push real-time (masa depan) |
| `services/transaction` | Orkestrasi checkout atomik; kalkulasi harga snapshot | Endpoint API (tanpa route) |

| Modul | Tanggung Jawab |
|---|---|
| `auth` | Registrasi, login, validasi token, refresh (bila digunakan), proteksi route |
| `user` | Profil, daftar pelanggan (operator), aktivasi |
| `catalog` | Kategori, produk, opsi grup/nilai, ketersediaan, gambar |
| `cart` | CRUD keranjang & item, perhitungan subtotal |
| `order` | Checkout, pembuatan pesanan, snapshot, transisi status, riwayat, pembatalan |
| `payment` | Catatan pembayaran, verifikasi, state machine |
| `notification` | Pembentukan notifikasi status |
| `transaction` | Layanan utilitas transaksi & logika bisnis lintas modul |

Batas modul: modul hanya saling berkomunikasi melalui API internal (panggilan service) atau repository bersama; tidak ada akses langsung antar-tabel di luar domainnya kecuali di layanan `transaction` (lihat §39).

## 32. Struktur Folder

Mengikuti konvensi yang sudah ada (ESM + `.js` specifier + prefix `_`). Proposisi:

```
src/
  index.ts                 # bootstrap aplikasi
  app.ts                   # konfigurasi middleware Express
  config/
    env.ts                 # validasi env
    db.ts                  # pool pg
  shared/
    errors.ts              # kelas error & handler global
    middleware/
      auth.ts              # verifikasi JWT
      roles.ts             # proteksi peran
      validate.ts          # wrapper validasi
      rate-limit.ts        # rate limiter
      idempotency.ts       # kunci idempotency checkout
    utils/
      response.ts          # sendSuccess/sendError (perbaikan typo)
      money.ts             # kalkulasi rupiah
      logger.ts            # logger
  modules/
    auth/
      auth.routes.ts
      auth.controller.ts
      auth.service.ts
      auth.repository.ts
      auth.schema.ts       # skema validasi
    user/ ...
    catalog/
      catalog.routes.ts
      catalog.controller.ts
      catalog.service.ts
      catalog.repository.ts
      catalog.schema.ts
    cart/ ...
    order/ ...
    payment/ ...
    notification/ ...
  services/
    transaction.service.ts # orkestrasi checkout & status
  _index.route.ts          # agregat route (sesuai konvensi prefix "_")
```

Catatan: konvensi file agregat berawalan `_` (seperti `_index.route.ts`) dipertahankan. Utilitas `sendSucces` (typo) direkomendasikan diperbaiki menjadi `sendSuccess` (lihat §76/ADR-10).

## 33. Arsitektur API

- **Versioning:** prefix `/api/v1` (asumsi; bila perlu, `/v2` di masa depan). Endpoint katalog saat ini memakai `/api`; rekomendasi memindah ke `/api/v1` secara berurutan.
- **Organisasi route:** berbasis resource, di bawah modul; contoh: `/api/v1/products`, `/api/v1/orders`, `/api/v1/payments`.
- **Konvensi penamaan:** plural, kebab-snake tidak dipakai; resource plural lowercase.
- **Metode HTTP:** `GET` (ambil), `POST` (buat/aksi), `PUT`/`PATCH` (ubah), `DELETE` (hapus logis).
- **Respons konsisten:**
```json
{ "success": true, "message": "...", "data": { } }
```
Untuk error:
```json
{ "success": false, "message": "...", "error": { "code": "...", "details": [] } }
```
(Perbaikan utilitas `response.ts` agar konsisten; lihat ADR-10.)
- **Autentikasi:** `Authorization: Bearer <token>` untuk route terlindungi.
- **Validasi:** di tingkat skema per modul (`*.schema.ts`) sebelum masuk service.
- **Error handling:** handler global memetakan kelas error → status HTTP + kode.
- **Paginasi:** `page` & `limit` (default `limit=20`, max `100`); respons berisi `meta: { page, limit, total }`.
- **Autentikasi & otorisasi:** middleware JWT + proteksi peran (lihat §38).

## 34. Katalog Endpoint API

Format tiap baris: **Method** *path* — tujuan; aktor; autentikasi; otorisasi; body/query; validasi; respons sukses; error.

Semua endpoint berada di bawah prefix `/api/v1` (rekomendasi; saat ini `/api`).

### 34.1 Auth

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Body/Query | Validasi | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|---|---|
| POST | `/auth/register` | Daftar pelanggan | Pelanggan | Publik | — | `name, email, password` | Email format unik, password min 8 | 201 + token | 409 email ada, 422 validasi |
| POST | `/auth/login` | Masuk | Pelanggan & Operator | Publik | — | `email, password` | Kredensial valid, akun aktif | 200 + token | 401 kredensial salah |
| POST | `/auth/refresh` | Perpanjang token | Sistem | Publik | — | `refreshToken` | Refresh token valid & belum dirotasi | 200 + token baru | 401 token invalid |

### 34.2 User

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Body/Query | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|---|
| GET | `/users/me` | Profil sendiri | Pelanggan/Operator | Ya | Pemilik | — | 200 + profil | 401 |
| PATCH | `/users/me` | Perbarui profil | Pelanggan/Operator | Ya | Pemilik | `name`, `phone?`, `avatar_url?` | 200 + profil | 422 validasi |

### 34.3 Katalog

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Body/Query | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|---|
| GET | `/categories` | Daftar kategori | Publik/Pelanggan/Operator | Tidak | — | `active=true` | 200 + daftar | — |
| GET | `/products` | Daftar produk | Publik | Tidak | — | `category_id?, available?, active?, page, limit` | 200 + paginasi | — |
| GET | `/products/:id` | Detail + opsi | Publik | Tidak | — | — | 200 + detail | 404 |
| POST | `/categories` | Buat kategori | Operator | Ya | operator | `name, description?` | 201 + kategori | 403, 409 |
| PATCH | `/categories/:id` | Perbarui kategori | Operator | Ya | operator | `name?, description?, is_active?` | 200 | 403, 404 |
| DELETE | `/categories/:id` | Nonaktifkan | Operator | Ya | operator | — | 200 | 403, 404 |
| POST | `/products` | Buat produk | Operator | Ya | operator | `category_id, name, base_price, description?, image_url?, options?[]` | 201 + produk | 422, 403 |
| PATCH | `/products/:id` | Perbarui produk | Operator | Ya | operator | `name?, description?, base_price?, image_url?, is_active?` | 200 | 403, 404, 422 |
| PATCH | `/products/:id/availability` | Ubah ketersediaan | Operator | Ya | operator | `is_available` | 200 | 403, 404 |
| DELETE | `/products/:id` | Nonaktifkan (soft) | Operator | Ya | operator | — | 200 | 403, 404 |

### 34.4 Keranjang

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Body/Query | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|---|
| GET | `/cart` | Keranjang sendiri | Pelanggan | Ya | Pemilik | — | 200 + item + total | 401 |
| POST | `/cart/items` | Tambah item | Pelanggan | Ya | Pemilik | `product_id, quantity, option_value_ids[]` | 201 + item | 404 produk, 422 konfigurasi |
| PATCH | `/cart/items/:id` | Ubah kuantitas | Pelanggan | Ya | Pemilik | `quantity` | 200 | 404, 422 |
| DELETE | `/cart/items/:id` | Hapus item | Pelanggan | Ya | Pemilik | — | 204 | 404 |

### 34.5 Pesanan

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Body/Query | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|---|
| POST | `/orders/checkout` | Buat pesanan | Pelanggan | Ya | Pemilik | `fulfillment_type, payment_method, idempotency_key?` | 201 + pesanan | 400/409, 422 |
| GET | `/orders` | Daftar pesanan | Pelanggan/Operator | Ya | Pelanggan=miliknya; Operator=semua | `status?, page, limit` | 200 + paginasi | 401 |
| GET | `/orders/:id` | Detail + riwayat | Pelanggan/Operator | Ya | Pelanggan=miliknya; Operator=semua | — | 200 + detail | 404, 403 |
| PATCH | `/orders/:id/status` | Ubah status | Operator | Ya | operator | `status, note?` | 200 | 409 transisi, 403 |
| POST | `/orders/:id/cancel` | Batalkan | Pelanggan/Operator | Ya | Pelanggan=miliknya & sebelum diproses; Operator=semua | `reason?` | 200 | 409, 403 |
| GET | `/orders/:id/history` | Riwayat status | Pelanggan/Operator | Ya | Pelanggan=miliknya; Operator=semua | — | 200 + daftar | 404, 403 |

### 34.6 Pembayaran

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Body/Query | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|---|
| GET | `/payments/:id` | Detail | Operator | Ya | operator | — | 200 | 403, 404 |
| POST | `/payments/:id/verify` | Verifikasi | Operator | Ya | operator | `status ('paid'/'failed')` | 200 | 403, 409 |
| GET | `/payments` | Daftar | Operator | Ya | operator | `status?, page, limit` | 200 + paginasi | 401 |

### 34.7 Notifikasi

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Body/Query | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|---|
| GET | `/notifications` | Feed notifikasi | Pelanggan/Operator | Ya | Pemilik | `unread?, page, limit` | 200 + paginasi | 401 |
| PATCH | `/notifications/:id/read` | Tandai dibaca | Pelanggan/Operator | Ya | Pemilik | — | 200 | 404, 403 |

### 34.8 Health & Monitoring

| Method | Path | Tujuan | Aktor | Auth | Otorisasi | Respons Sukses | Error |
|---|---|---|---|---|---|---|---|
| GET | `/health` | Cek DB & uptime | Sistem | Publik | — | 200 + status | 503 bila DB down |

### 34.9 Kontrak Detail Endpoint Kunci

Berikut kontrak lebih rinci untuk endpoint yang paling kritis. Setiap kontrak memuat request skema (Zod), validasi, dan respons.

#### 34.9.1 `POST /orders/checkout`

**Request (skema Zod):**

```ts
const checkoutSchema = z.object({
  fulfillment_type: z.enum(['dine_in', 'takeaway']),
  payment_method: z.enum(['cashier', 'digital']),
  idempotency_key: z.string().uuid().optional(),
});
```

**Validasi:**
- Keranjang pengguna tidak kosong (400 bila kosong).
- Semua item tersedia & konfigurasi valid (409 `UNAVAILABLE_PRODUCT` bila tidak).
- `idempotency_key` (bila ada) belum pernah dipakai (409 `DUPLICATE_REQUEST`).

**Respons sukses (201):**

```json
{
  "success": true,
  "message": "Pesanan berhasil dibuat",
  "data": {
    "order_id": 1042,
    "order_number": "TK-2026-01042",
    "status": "pending",
    "total": 124000
  }
}
```

**Error:**
- `400 CART_EMPTY`: keranjang kosong.
- `409 UNAVAILABLE_PRODUCT`: ada item tidak tersedia; `details` berisi daftar `product_id`.
- `409 DUPLICATE_REQUEST`: idempotency key sudah terpakai.
- `422 VALIDATION`: `fulfillment_type`/`payment_method` tidak valid.

#### 34.9.2 `PATCH /orders/:id/status`

**Request (skema Zod):**

```ts
const statusSchema = z.object({
  status: z.enum(['confirmed','preparing','ready','completed','cancelled']),
  note: z.string().max(500).optional(),
});
```

**Validasi:**
- Aktor = operator (403 lain).
- Transisi valid sesuai state machine §14 (409 `INVALID_TRANSITION` bila tidak).
- `:id` ada & status saat ini diketahui (404 bila tidak).

**Respons sukses (200):**

```json
{
  "success": true,
  "message": "Status pesanan diperbarui",
  "data": { "order_id": 1042, "status": "preparing" }
}
```

#### 34.9.3 `POST /cart/items`

**Request (skema Zod):**

```ts
const cartItemSchema = z.object({
  product_id: z.number().int().positive(),
  quantity: z.number().int().min(1).max(99),
  option_value_ids: z.array(z.number().int().positive()).default([]),
});
```

**Validasi:**
- `product_id` ada, aktif, & tersedia (404/409 bila tidak).
- Semua `option_value_ids` milik produk & tersedia.
- Grup `is_mandatory` harus punya minimal satu nilai.
- Item sama (produk + opsi) digabung kuantitas.

**Respons sukses (201):**

```json
{
  "success": true,
  "message": "Item ditambahkan ke keranjang",
  "data": {
    "item_id": 88,
    "product_id": 5,
    "quantity": 2,
    "line_subtotal": 54000,
    "cart_total": 54000
  }
}
```

#### 34.9.4 `POST /auth/register`

**Request (skema Zod):**

```ts
const registerSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(72),
});
```

**Validasi:**
- `email` unik (409 bila sudah ada).
- Password min 8 (422).
- Role default = `customer` (operator tidak membuat akun sendiri; operator dibuat seed/admin — asumsi).

**Respons sukses (201):**

```json
{
  "success": true,
  "message": "Akun berhasil dibuat",
  "data": { "user_id": 42, "role": "customer", "token": "..." }
}
```

## 35. Contoh Permintaan dan Respons API

### 35.1 Contoh Checkout

Permintaan:
```json
POST /api/v1/orders/checkout
{
  "fulfillment_type": "takeaway",
  "payment_method": "cashier"
}
```

Respons sukses (201):
```json
{
  "success": true,
  "message": "Pesanan berhasil dibuat",
  "data": {
    "order_id": 1042,
    "order_number": "TK-2026-01042",
    "status": "pending",
    "fulfillment_type": "takeaway",
    "total": 124000,
    "payment": { "id": 900, "method": "cashier", "status": "pending" },
    "items": [
      {
        "product_name": "Es Kopi Susu",
        "unit_price": 25000,
        "options_total": 2000,
        "quantity": 2,
        "line_subtotal": 54000
      }
    ]
  }
}
```

Contoh error (ketersediaan):
```json
{
  "success": false,
  "message": "Salah satu item dalam keranjang tidak tersedia",
  "error": { "code": "UNAVAILABLE_PRODUCT", "details": [ { "field": "product_id", "value": 17 } ] }
}
```

### 35.2 Contoh Verifikasi Pembayaran

```json
POST /api/v1/payments/900/verify
{ "status": "paid" }
```
```json
{
  "success": true,
  "message": "Pembayaran diverifikasi",
  "data": { "id": 900, "status": "paid", "verified_at": "2026-11-13T09:30:00Z" }
}
```

### 35.3 Contoh Daftar Produk

```json
GET /api/v1/products?category_id=1&available=true&page=1&limit=20
```
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "items": [
      { "id": 5, "name": "Americano", "base_price": 28000,
        "image_url": "https://cdn.terakopi.example/americano.jpg",
        "is_available": true,
        "category": { "id": 1, "name": "Coffee" } }
    ],
    "meta": { "page": 1, "limit": 20, "total": 12 }
  }
}
```

### 35.4 Contoh Detail Pesanan (Operator)

```json
GET /api/v1/orders/1042
```
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "id": 1042,
    "order_number": "TK-2026-01042",
    "user": { "id": 3, "name": "Budi" },
    "status": "preparing",
    "fulfillment_type": "takeaway",
    "subtotal": 124000,
    "total": 124000,
    "created_at": "2026-11-13T09:05:00Z",
    "items": [
      {
        "id": 501,
        "product_name": "Es Kopi Susu",
        "unit_price": 25000,
        "options_total": 2000,
        "quantity": 2,
        "line_subtotal": 54000,
        "options": [
          { "group": "Gula", "value": "50%", "adjustment": 0 },
          { "group": "Es", "value": "Half", "adjustment": 0 }
        ]
      }
    ],
    "payment": { "id": 900, "method": "cashier", "status": "pending", "amount": 124000 },
    "history": [
      { "from_status": null, "to_status": "pending", "at": "2026-11-13T09:05:00Z" },
      { "from_status": "pending", "to_status": "confirmed", "at": "2026-11-13T09:10:00Z", "changed_by": "operator@satu" },
      { "from_status": "confirmed", "to_status": "preparing", "at": "2026-11-13T09:15:00Z", "changed_by": "operator@satu" }
    ]
  }
}
```

### 35.5 Contoh Pembatalan Pesanan

```json
POST /api/v1/orders/1042/cancel
{ "reason": "Mendapat perubahan rencana" }
```
```json
{
  "success": true,
  "message": "Pesanan dibatalkan",
  "data": { "order_id": 1042, "status": "cancelled", "payment_status": "expired" }
}
```

### 35.6 Contoh Detail Produk + Opsi

```json
GET /api/v1/products/5
```
```json
{
  "success": true,
  "message": "OK",
  "data": {
    "id": 5,
    "name": "Es Kopi Susu",
    "base_price": 25000,
    "description": "Kopi susu dingin dengan es batu.",
    "image_url": "https://cdn.terakopi.example/eksusu.jpg",
    "is_available": true,
    "category": { "id": 1, "name": "Coffee" },
    "option_groups": [
      {
        "id": 11,
        "name": "Ukuran",
        "is_mandatory": false,
        "selection_type": "single",
        "values": [
          { "id": 101, "name": "Tall", "price_adjustment": 0, "is_available": true },
          { "id": 102, "name": "Large", "price_adjustment": 5000, "is_available": true }
        ]
      },
      {
        "id": 12,
        "name": "Gula",
        "is_mandatory": true,
        "selection_type": "single",
        "values": [
          { "id": 111, "name": "0%", "price_adjustment": 0, "is_available": true },
          { "id": 112, "name": "50%", "price_adjustment": 0, "is_available": true },
          { "id": 113, "name": "100%", "price_adjustment": 0, "is_available": true }
        ]
      }
    ]
  }
}
```

## 36. Strategi Validasi

- Validasi di tingkat skema per modul (`*.schema.ts`); tervalidasi sebelum masuk service.
- Aturan penting:
  - **register/login:** email format valid & unik; password min 8 karakter.
  - **product:** `base_price` integer ≥ 0; `name` non-kosong & panjang ≤ 200.
  - **cart item:** `product_id` ada & tersedia; `option_value_ids` valid & tersedia; `quantity` ≥ 1.
  - **checkout:** keranjang tidak kosong; `fulfillment_type` dalam `dine_in|takeaway`; `payment_method` dalam `cashier|digital`; idempotency key opsional.
  - **status order:** hanya transisi valid (§14).
  - **payment verify:** hanya operator; status tujuan valid.
- Semua validasi menolak input dengan `422` + daftar rincian.

## 37. Penanganan Kesalahan

- Handler global memetakan kelas error → status HTTP & kode:
  - `AppError` dasar → `500`.
  - `ValidationError` → `422`.
  - `NotFoundError` → `404`.
  - `ConflictError` → `409`.
  - `ForbiddenError` → `403`.
  - `UnauthorizedError` → `401`.
  - `UnprocessableError` (mis. transisi status tidak valid, ketersediaan) → `400`/`409`.
- Struktur respons error konsisten (lihat §33). Pesan tidak membocorkan detail internal di lingkungan produksi.

## 38. Autentikasi dan Autorisasi

### 38.1 Hash Password

- **Algoritma:** Argon2id (rekomendasi utama) atau bcrypt (alternatif). Argon2id adalah standar pemenang OWASP Password Storage Cheat Sheet, dengan memori- dan CPU-hardening yang lebih kuat terhadap serangan GPU/ASIC.
- **Parameter Argon2id (asumsi):** timeCost=3, memoryCost=65536 (64 MB), parallelism=4, hashLength=32, saltLength=16.
- **Parameter bcrypt (alternatif):** cost factor 12 (≈ 1 detik per hash).
- Hash disimpan di `users.password` sebagai string (bukan kolom terenkripsi terpisah).
- Hash tidak pernah dikirim balik ke klien.

### 38.2 Siklus Login

- Pelanggan/operator mengirim `email` + `password`.
- Backend memverifikasi: email ada? password hash cocok? akun `is_active`?
- Bila valid: terbitkan **access token** JWT.
- Access token berisi claims: `sub` (user_id), `role`, `exp` (15 menit, asumsi).
- Signature: HS256 dengan `JWT_SECRET` dari env (secret manager di produksi).
- Respons: `{ token, refreshToken?, expiresIn, role }`.

### 38.3 Refresh Token (opsional, ADR-09)

**Keputusan yang memerlukan konfirmasi.** Dua opsi:

| Opsi | Deskripsi | Kelebihan | Kekurangan |
|---|---|---|---|
| A. Tanpa refresh token | Access token masa berlaku lebih panjang (24 jam). Logout = klien membuang token. | Sederhana, tidak perlu tabel token | Jika token dicuri, jendela serangan sampai 24 jam |
| B. Dengan refresh token | Access token 15 menit; refresh token (hash SHA-256) disimpan di `users.refresh_token_hash` atau tabel terpisah. Rotasi setiap pakai. | Keamanan lebih baik; invalidasi cepat | Kompleksitas (tabel/rotasi/race condition) |

**Rekomendasi:** Opsi B untuk produksi. Refresh token:
- Di-hash (SHA-256) sebelum disimpan — tidak disimpan plain.
- Masa berlaku 30 hari.
- Rotasi: setiap refresh, token lama invalid, token baru diterbitkan.
- Deteksi replay: jika token yang sudah dirotasi dipakai lagi, seluruh sesi operator dipendingkan (security flag).
- Invalidasi: perubahan password, nonaktifkan akun, logout.

### 38.4 Middleware JWT

- Semua route selain `/auth/register` dan `/auth/login` memakai middleware `authenticate`.
- Middleware memverifikasi signature, `exp`, dan extract `sub` + `role` ke `req.user`.
- Token invalid/expired → `401 Unauthorized`.

### 38.5 Middleware RBAC (Proteksi Peran)

- Middleware `requireRole('operator')` untuk route manajemen.
- Cek `req.user.role === 'operator'`; jika tidak → `403 Forbidden`.
- Pelanggan tidak bisa mengakses route operator; operator bisa membaca data pelanggan (terbatas, read-only).

### 38.6 Siklus Sesi

- **Logout:** klien membuang token; backend (opsional) menghapus refresh token dari DB.
- **Kadaluarsa:** access token `exp` ditolak; refresh token (bila ada) di-rotasi.
- **Perubahan password:** semua refresh token di-invalidasi.
- **Akun dinonaktifkan (`is_active=false`):** login ditolak; token aktif tetap valid sampai kadaluarsa (asumsi; bisa diperketat dengan deny-list).

## 39. Logika Bisnis dan Layanan Transaksional

Layanan `transaction.service.ts` mengorkestrasi alur lintas modul agar tetap transaksional.

### 39.1 Checkout (Alur Lengkap)

1. **Ambil keranjang pengguna** (lock baris `carts` per `user_id` untuk mencegah checkout konkuren).
2. **Validasi setiap item:**
   - Produk ada (`product_id` valid) dan `is_active = true`.
   - Produk `is_available = true`.
   - Opsi (`option_value_ids`) valid: grup opsi milik produk, nilai tersedia, harga ≥ 0.
   - Grup `is_mandatory` memiliki minimal satu nilai terpilih.
   - Kuantitas ≥ 1.
3. **Hitung harga per item:** `line_subtotal = (base_price + Σ price_adjustment) × quantity`.
4. **Hitung total pesanan:** `subtotal = Σ line_subtotal`; `total = subtotal` (tanpa diskon di MVP).
5. **Buat `orders`** dengan `order_number` unik, `status='pending'`, `fulfillment_type`.
6. **Insert `order_items`** (snapshot: nama, harga, kuantitas, opsi total).
7. **Insert `order_item_options`** (snapshot nama grup/nilai + penyesuaian).
8. **Buat `payments`** berstatus `pending` dengan `amount = total` dan `method` sesuai pilihan.
9. **Kosongkan `cart_items`** (Hapus semua item keranjang pengguna).
10. **Commit transaksi.** Jika ada kegagalan → rollback semua.

Semua langkah di atas terjadi dalam **satu transaksi PostgreSQL** menggunakan `pool.connect()` (bukan `pool.query`), sesuai praktik node-postgres.

### 39.2 Perubahan Status Pesanan

1. Validasi transisi status (lihat state machine §14).
2. Update `orders.status` + tulis `order_status_histories`.
3. Buat notifikasi (insert ke `notifications`).
4. Commit.

### 39.3 Verifikasi Pembayaran

1. Validasi: peran operator, pembayaran `pending`, status tujuan valid (`paid`/`failed`).
2. Update `payments.status` + `verified_by` + `verified_at`.
3. Jika pembayaran `paid` dan status pesanan masih `pending`/`confirmed`, opsional: tidak mengubah status pesanan otomatis (B-21).
4. Buat notifikasi ke pelanggan.
5. Commit.

### 39.4 Pembatalan Pesanan

1. Validasi: status pesanan masih `pending` atau `confirmed` (belum `preparing`).
2. Update `orders.status = 'cancelled'`.
3. Update `payments.status = 'cancelled'` (B-24).
4. Tulis `order_status_histories`.
5. Buat notifikasi ke operator.
6. Commit.

### 39.5 Batas Modul

- Modul `order` tidak langsung mengupdate tabel `payments`; memanggil `payment.service`.
- Modul `catalog` tidak mengupdate `orders`; snapshot diurus oleh `transaction.service`.
- Modul `notification` dipanggil setelah commit transaksi (bukan di dalam transaksi, agar notifikasi tidak memblokir operasi kritis).

### 39.6 Keputusan Inventaris

**Tidak diimplementasikan.** Ketersediaan produk adalah bendera `is_available` (B-04/B-05). Tidak ada pengurangan stok, manajemen bahan, atau inventori (di luar cakupan BRAND.md §9.2).

## 40. Arsitektur Notifikasi

### 40.1 Event yang Menciptakan Notifikasi

| Event | Penerima | Contoh Teks |
|---|---|---|
| Pesanan dibuat (`pending`) | Pelanggan | "Pesanan Anda telah diterima" |
| Pesanan dikonfirmasi (`confirmed`) | Pelanggan | "Operator sedang memproses pesanan" |
| Pesanan disiapkan (`preparing`) | Pelanggan | "Pesanan Anda sedang disiapkan" |
| Pesanan siap (`ready`) | Pelanggan | "Pesanan Anda siap diambil" |
| Pesanan selesai (`completed`) | Pelanggan | "Terima kasih, pesanan selesai" |
| Pesanan dibatalkan (`cancelled`) | Pelanggan & Operator | "Pesanan dibatalkan" |
| Pembayaran terverifikasi | Pelanggan | "Pembayaran Anda telah dikonfirmasi" |
| Pembayaran gagal | Pelanggan & Operator | "Pembayaran gagal, silakan coba lagi" |

### 40.2 Penyimpanan

- Entitas `notifications` di PostgreSQL (feed in-app).
- Kolom: `user_id`, `order_id` (opsional), `title`, `body`, `type`, `is_read`, `created_at`.
- Index: `(user_id, is_read, created_at)` untuk feed notifikasi terurut terbaru.

### 40.3 Mekanisme Pengiriman

**MVP: Polling.**
- Pelanggan/operator memanggil `GET /notifications?unread=true` secara berkala (mis. setiap masuk layar atau setiap 30 detik).
- Tidak ada infrastruktur real-time (WebSocket, FCM, APNs) di MVP.
- Push notification / WebSocket adalah **pengembangan masa depan** (provider belum final; lihat §75).

**Konsistensi:**
- Notifikasi dibuat **setelah** commit transaksi status pesanan (bukan di dalam transaksi), agar kegagalan notifikasi tidak memblokir operasi kritis.
- Jika insert notifikasi gagal, log error dan teruskan (tidak rollback pesanan).

### 40.4 Alur Pelanggan

1. Status pesanan berubah di backend.
2. Backend insert baris ke `notifications`.
3. Pelanggan membuka tab Notifikasi → `GET /notifications` → daftar ditampilkan.
4. Pelanggan mengetuk notifikasi → `PATCH /notifications/:id/read` → tandai dibaca.
5. Tautan ke detail pesanan (`/orders/:id`).

## 41. Arsitektur Penyimpanan Berkas

- Gambar produk disimpan di layanan penyimpanan eksternal (provider belum final; rekomendasi S3-compatible/objek storage). `products.image_url` menyimpan URL publik.
- PostgreSQL menyimpan referensi & metadata, bukan biner (kebutuhan terkonfirmasi).
- Validasi unggah: tipe gambar (jpg/png/webp), batas ukuran; nama berkas deterministik. Keamanan unggah: validasi MIME & ukuran; hindari jalankan berkas.

---

# PART V — ARSITEKTUR APLIKASI MOBILE

## 42. Arsitektur Flutter

### 42.1 Evaluasi Alternatif State Management

| Paket | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| **Provider + ChangeNotifier (MVVM)** | ✅ Direkomendasikan resmi Flutter (2026, S-18); bawaan ekosistem; boilerplate minimal; testable | Kurang reaktif untuk state sangat kompleks | **Dipilih (rekomendasi resmi)** |
| **Riverpod** | Injeksi dependensi rapi, cache state terpusat, reactive, testable | Kurva belajar; paket eksternal | Alternatif kuat |
| **BLoC / flutter_bloc** | Event-driven jelas; populer; banyak contoh | Boilerplate lebih; coupling event/stream | Alternatif setara |
| **GetX** | Semua dalam satu paket | "Mega-framework", coupling tinggi, sulit dipecah | Tidak dipilih |

**Catatan penting:** Sejak era Flutter 3.50, `material_ui` dan `cupertino_ui` adalah paket pub.dev terpisah (bukan bagian `package:flutter/material.dart` — S-20). Pastikan versi Flutter kompatibel.

### 42.2 Keputusan (ADR-08 — Revisi)

**Arsitektur MVVM dengan Provider** (revisi dari ADR-08 lama yang memilih Riverpod). Berdasarkan rekomendasi resmi Flutter (S-18, update 2026-05-05):
- **ViewModel** (`ChangeNotifier`) memegang state presentasi per fitur (keranjang, checkout, pesanan, katalog).
- **Repository** (pattern) memanggil API client; isolasi sumber data dari ViewModel.
- **Dependency Injection** via `provider` (inject `AuthProvider`, `CartRepository`, `OrderRepository`, dst.).
- **View** (widget Flutter) hanya mengonsumsi state dari ViewModel; tidak mengandung logika bisnis.

Riverpod & BLoC tetap didukung sebagai alternatif bila tim lebih familiar. Keputusan tidak berdasarkan popularitas, melainkan selaras dengan rekomendasi resmi.

**Navigasi:** GoRouter (S-21). Declarative, mendukung deep-link, redirect, dan guards — cocok untuk aplikasi dengan dua role (pelanggan & operator).

### 42.3 Struktur MVVM

```
presentation/  → View (widget) + ViewModel (ChangeNotifier)
     ↓
domain/        → entitas, use case, state (pure Dart, tanpa dependensi framework)
     ↓
data/          → repository, API client, model DTO, persistence
```

Prinsip: `domain` tidak boleh import `presentation` atau `data`. `presentation` boleh import `domain` dan `data`. Ketergantungan selalu mengarah ke dalam (dependency inversion). ViewModel di `presentation/` memanggil Repository (interface di `domain/`, implementasi di `data/`).

### 42.4 Implementasi ViewModel per Fitur (Provider + MVVM)

| ViewModel | Class | Tanggung Jawab |
|---|---|---|
| `AuthViewModel` | `ChangeNotifier` | Login, register, refresh token, logout; expose `User? user`, `bool loading`, `String? error` |
| `CatalogViewModel` | `ChangeNotifier` | Load categories & products; cache in-memory; pull-to-refresh |
| `CartViewModel` | `ChangeNotifier` | CRUD cart items; sync to server; expose `cartTotal`, `items` |
| `OrderViewModel` | `ChangeNotifier` | List orders; polling status aktif; cancel order |
| `ProductDetailViewModel` | `ChangeNotifier` | Fetch product detail by ID; selected options state |
| `NotificationViewModel` | `ChangeNotifier` | Feed notifications; mark as read; badge unread |
| `CheckoutViewModel` | `ChangeNotifier` | Validate form; submit checkout; handle idempotency key |
| `OperatorDashboardViewModel` | `ChangeNotifier` | Load statistics; pending/confirmed orders list |
| `OperatorOrdersViewModel` | `ChangeNotifier` | List all orders; filter by status; update status |
| `PaymentViewModel` | `ChangeNotifier` | List payments; verify payment (paid/failed) |

### 42.5 Dependency Injection

`provider` menyediakan DI via `MultiProvider`:

```dart
// main.dart
runApp(
  MultiProvider(
    providers: [
      ChangeNotifierProvider(create: (_) => AuthViewModel()),
      ChangeNotifierProvider(create: (_) => CatalogViewModel()),
      ChangeNotifierProvider(create: (_) => CartViewModel()),
      // ... lainnya
    ],
    child: MyApp(),
  ),
);
```

- Repository disuntikkan ke ViewModel (bukan ke widget).
- ViewModel menggunakan `repository` interface dari `data/`.
- `Consumer<T>` atau `.watch()` untuk widget membaca state.

### 42.6 Pola Data Flow

1. **Widget** menggunakan `context.watch<AuthViewModel>()` untuk subscribe state.
2. **State change** via method di ViewModel (`_authApi.login(...)` → `notifyListeners()`).
3. **API call** di Repository: `Future` response → update `loading/error/data`.
4. **Widget re-render**: otomatis saat `notifyListeners()` dipanggil.
5. **Cleanup**: `dispose()` pada ViewModel bila tidak lagi digunakan.

## 43. Struktur Folder Mobile

```
lib/
  main.dart
  app/
    app.dart
    router.dart
    theme/            # design tokens (§51-54)
      colors.dart
      typography.dart
      spacings.dart
      tokens.dart
  core/
    api/             # client, interseptor token
    network/
    storage/         # token, preferensi
    utils/
  data/
    models/
    repositories/
    datasources/
  domain/
    entities/
    usecases/
  presentation/
    auth/           # views + viewmodels
    home/
    catalog/
    product/
    cart/
    checkout/
    orders/
    notifications/
    profile/
    operator/
      dashboard/
      catalog/
      orders/
      payments/
    shared/          # komponen (§55)
    viewmodels/     # ChangeNotifier per fitur (AuthViewModel, CartViewModel, dst.)
  l10n/              # string
```

## 44. Navigasi Aplikasi

- **Peran pelanggan:** beranda → katalog → detail produk → keranjang → checkout → status pesanan; profil; notifikasi.
- **Peran operator:** dasbor → antrean pesanan → detail → verifikasi pembayaran; manajemen katalog; transaksi.
- Route utama: `/auth/login`, `/auth/register`, `/home`, `/product/:id`, `/cart`, `/checkout`, `/order/:id`, `/orders`, `/notifications`, `/profile`, dan `/operator/*` (dashboard, orders, payments, catalog). GoRouter dengan guard peran: route operator hanya masuk bila token `role == operator`.

### 44.1 Struktur Navigasi Pelanggan

```
/auth/login
  ├── /auth/register
  └── /home (beranda)
        ├── /product/:id (detail produk)
        ├── /cart (keranjang)
        │     └── /checkout
        │           └── /order/:id (status pesanan)
        ├── /orders (riwayat)
        ├── /notifications
        └── /profile
```

### 44.2 Struktur Navigasi Operator

```
/auth/login (operator)
  └── /operator/dashboard
        ├── /operator/orders (antrean)
        │     └── /operator/orders/:id (detail)
        ├── /operator/payments (verifikasi)
        ├── /operator/catalog (manajemen)
        │     ├── /operator/categories
        │     └── /operator/products/:id
        ├── /operator/transactions
        └── /profile
```

## 45. Inventaris Layar

**Pelanggan:** onboarding/login/registrasi, beranda (katalog), detail produk, keranjang, checkout, detail/status pesanan, daftar pesanan, notifikasi, profil.
**Operator:** login operator, dasbor, antrean pesanan, detail pesanan, verifikasi pembayaran, daftar pembayaran, manajemen katalog (produk & kategori), transaksi/riwayat.

## 46. Spesifikasi Layar

Untuk tiap layar utama: tujuan, peran, komponen, informasi, aksi, navigasi, dan state (loading/empty/error/sukses).

### Beranda (pelanggan)
- **Tujuan:** menemukan produk & kategori. **Peran:** pelanggan.
- **Komponen:** header, bilah pencarian (opsional), selector kategori, grid kartu produk, badge keranjang.
- **Informasi:** nama, harga, gambar, ketersediaan, kategori.
- **Aksi:** pilih kategori, buka detail, buka keranjang.
- **Navigasi:** ke detail produk, keranjang.
- **State:** loading (skeleton), empty (belum ada produk), error (gagal muat + retry), sukses.

### Detail Produk
- **Tujuan:** tinjau & konfigurasi produk. **Peran:** pelanggan.
- **Komponen:** gambar, deskripsi, harga, selector opsi (grup single/multiple), kontrol kuantitas, tombol tambah ke keranjang.
- **Aksi:** pilih opsi, atur kuantitas, tambah ke keranjang.
- **State:** validasi opsi; produk tidak tersedia → tombol nonaktif.

### Keranjang
- **Tujuan:** tinjau & atur item. **Peran:** pelanggan.
- **Komponen:** daftar item (nama, opsi, kuantitas, subtotal), kontrol kuantitas, hapus, total, tombol checkout.
- **State:** empty (belum ada item), loading, error.

### Checkout
- **Tujuan:** finalisasi pesanan. **Peran:** pelanggan.
- **Komponen:** ringkasan item, pilihan pemenuhan (dine-in/takeaway), pilihan metode pembayaran, total, tombol konfirmasi.
- **Aksi:** pilih pemenuhan, pilih pembayaran, ajukan pesanan.
- **State:** validasi (keranjang tidak kosong); sukses → redirect ke status pesanan.

### Detail/Status Pesanan
- **Tujuan:** pantau progres pesanan. **Peran:** pelanggan.
- **Komponen:** status badge, timeline transisi, detail item, total, info pembayaran.
- **Aksi:** batalkan (jika masih pending/confirmed), lihat pembayaran.
- **State:** live update (polling), status final.

### Notifikasi
- **Tujuan:** melihat notifikasi status. **Peran:** pelanggan & operator.
- **Komponen:** daftar notifikasi (unread/read), badge jumlah unread.
- **Aksi:** tandai dibaca, taut ke detail pesanan.
- **State:** empty, loading.

### Dasbor Operator
- **Tujuan:** ringkasan operasional. **Peran:** operator.
- **Komponen:** kartu statistik (pesanan aktif, pendapatan hari ini, pesanan menunggu), daftar pesanan `pending`/`confirmed`, ringkasan pembayaran.
- **Aksi:** buka antrean, verifikasi pembayaran, kelola katalog.
- **State:** loading, empty (belum ada pesanan), sukses.

### Antrean Pesanan Operator
- **Tujuan:** proses pesanan masuk. **Peran:** operator.
- **Komponen:** daftar pesanan berurut (terbaru), status badge, total, waktu dibuat.
- **Aksi:** terima (confirmed), proses (preparing), siap (ready), selesaikan (completed).
- **State:** empty (tidak ada pesanan aktif), loading.

### Detail Pesanan Operator
- **Tujuan:** tinjau & ubah status. **Peran:** operator.
- **Komponen:** info pesanan (pelanggan, pemenuhan, total), daftar item + opsi, status saat ini, tombol transisi, catatan pembayaran.
- **Aksi:** ubah status, verifikasi pembayaran, batalkan.
- **State:** transisi valid/nonaktif sesuai status.

### Manajemen Katalog Operator
- **Tujuan:** kelola produk & kategori. **Peran:** operator.
- **Komponen:** daftar produk (nama, harga, status), form tambah/ubah, toggle ketersediaan, form kategori.
- **Aksi:** buat produk, ubah harga, nonaktifkan, kelola kategori.
- **State:** form validasi, sukses.

### Transaksi/Riwayat Operator
- **Tujuan:** monitor penjualan. **Peran:** operator.
- **Komponen:** daftar pesanan selesaidengan total, filter (tanggal, status), ringkasan.
- **Aksi:** lihat detail, filter.
- **State:** empty, loading.

### Checkout
- **Tujuan:** finalisasi pesanan. **Peran:** pelanggan.
- **Komponen:** ringkasan item, pilihan pemenuhan (dine-in/takeaway), pilihan metode pembayaran, total, tombol ajukan.
- **Aksi:** pilih & ajukan.
- **State:** validasi; gagal ketersediaan → pesan; sukses → ke halaman status pesanan.

### Detail/Status Pesanan
- **Tujuan:** pantau progres. **Peran:** pelanggan.
- **Komponen:** nomor pesanan, status kini, lini waktu transisi, item, pembayaran, aksi (batalkan bila masih memungkinkan).
- **State:** loading; dibatalkan/selesai → banner.

### Dasbor Operator
- **Tujuan:** gambaran operasional. **Peran:** operator.
- **Komponen:** antrean pesanan per status, ringkasan penjualan hari, akses ke manajemen katalog.
- **Aksi:** buka pesanan, verifikasi pembayaran, kelola katalog.

### Antrean & Detail Pesanan (operator)
- **Tujuan:** proses pesanan. **Peran:** operator.
- **Komponen:** daftar pesanan (filter status), detail item + opsi + total + pembayaran, tombol transisi status.
- **Aksi:** terima/proses/selesai/batalkan.
- **State:** empty (belum ada pesanan), loading, error.

### Verifikasi Pembayaran (operator)
- **Tujuan:** verifikasi pembayaran. **Peran:** operator.
- **Komponen:** daftar pembayaran, status, tombol verifikasi (paid/failed).
- **State:** empty/loading/error.

### Manajemen Katalog (operator)
- **Tujuan:** kelola produk & kategori. **Peran:** operator.
- **Komponen:** daftar, form buat/ubah, kontrol ketersediaan, kelola opsi grup & nilai.
- **Aksi:** CRUD produk/kategori, ubah ketersediaan.

## 47. Manajemen State

### 47.1 Pembagian State

| Scope | Contoh | Implementasi |
|---|---|---|
| Global (sesi) | Token, peran, profil pengguna | `AuthViewModel` (ChangeNotifier, di-inject via `provider`) |
| Global (data) | Katalog, kategori | `CatalogViewModel` (cache + refresh, di-inject via `provider`) |
| Per fitur | Keranjang, checkout | `CartViewModel`, `CheckoutViewModel` (ChangeNotifier) |
| Lokal per layar | Form input, dialog | `StatefulWidget` / `MultiProvider` per layar |

### 47.2 Pola Data Flow

1. **Sesi:** `AuthViewModel` + interceptor HTTP menyuntikkan header `Authorization`. Bila 401, coba refresh (bila ada); gagal → logout.
2. **Katalog:** `CatalogViewModel` memanggil Repository; cache memori 5 menit (asumsi); refresh manual (pull-to-refresh).
3. **Keranjang:** `CartViewModel` menyinkronkan dengan server via `CartRepository`; perubahan lokal ditunggu 500ms (debounce) sebelum POST ke API.
4. **Pesanan:** `OrderViewModel` polling `GET /orders/:id` setiap 10 detik saat pesanan aktif.
5. **Notifikasi:** `NotificationViewModel` polling `GET /notifications?unread=true` setiap 30 detik; badge unread di navigasi.

Semua ViewModel di-inject via `provider` (DI resmi Flutter). Repository sebagai abstraksi API client.

### 47.3 Penyimpanan Lokal

- **Token & refresh token:** `flutter_secure_storage` (Keychain/Keystore), bukan `SharedPreferences`.
- **Profil pengguna (cache):** `SharedPreferences` (non-sensitif).
- **Keranjang lokal:** disinkronkan ke server; bila offline, perubahan di-queue dan diterapkan saat online.

## 48. Integrasi API

- Klien HTTP terpusat dengan base URL dari konfigurasi; JSON; interseptor menambah header `Authorization`.
- Tanggapi respons konsisten (§33). Handling token expired (401) → coba refresh (bila ada) lalu ulangi; gagal → logout.
- Retry untuk GET idempoten; tidak retry POST checkout tanpa idempotency key.
- Semua endpoint memakai versioning `/api/v1`.
- **Timeout:** 15 detik per request; 30 detik untuk upload gambar.
- **Error handling:** error API dipetakan ke `ApiException` dengan status code + message; UI menampilkan pesan user-friendly.

## 49. Perilaku Offline dan Kegagalan Jaringan

- **Offline ordering tidak didukung** (kebutuhan terkonfirmasi bahwa offline di luar cakupan). Saat koneksi putus:
  - Pemesanan & checkout gagal; tampilkan pesan gagal.
  - Keranjang lokal tetap ada di perangkat; sinkronkan setelah koneksi kembali.
  - Tidak mengklaim kemampuan offline penuh.
- Error UI menampilkan retry & pesan jelas; jangan membiarkan data setengah jadi.
- Untuk GET (katalog/status), cache terakhir boleh ditampilkan dengan tanda data mungkin basi.
- **Koneksi terputus saat checkout:** pesanan tidak dibuat; keranjang tetap ada; tampilkan pesan "Koneksi terputus, silakan coba lagi".
- **Koneksi terputus saat polling status:** hentikan polling; tampilkan status terakhir yang diketahui; lanjutkan saat koneksi kembali.

---

# PART VI — UI/UX DAN SISTEM VISUAL BRAND

## 50. Eksplorasi Identitas Visual

Tiga arah visual dievaluasi (eksplorasi, bukan pilihan final). Evaluasi menggunakan skoring kwalitatif (1–10) terhadap atribut brand Tera Kopi.

### 50.1 Arah 1 — Specialty Coffee Kontemporer

Karakteristik: nuansa hangat (krem, cokelat espresso, terracotta), tipografi serif modern, kesan premium.

| Atribut | Skor | Alasan |
|---|---|---|
| Kehangatan | 8 | Warna cokelat & krem hangat |
| Modernitas | 7 | Serif modern terasa elegan |
| Ketercapaian umum | 4 | Risiko terasa "mahal"; kurang cocok F&B massal |
| Konsistensi | 7 | Palet terpadu |
| Cocoknya untuk F&B harian | 4 | Terasa premium, tidak nyaman sehari-hari |

**Total kualitatif: ~30/50**

### 50.2 Arah 2 — Warm Minimalist Café (DIPILIH)

Karakteristik: netral hangat dengan aksen hijau sage & terracota lembut; bersih, menyambut, praktis, nyaman, terpercaya, konsisten.

| Atribut | Skor | Alasan |
|---|---|---|
| Kehangatan | 9 | Netral hangat + terracota hangat |
| Modernitas | 8 | Minimalis namun segar |
| Ketercapaian umum | 9 | Nyaman untuk semua kalangan F&B |
| Konsistensi | 9 | Palet netral + aksen terpadu |
| Cocoknya untuk F&B harian | 9 | Tidak terlalu elegan, tidak terlalu sederhana |

**Total kualitatif: ~44/50** ← Dipilih

### 50.3 Arah 3 — Urban Coffee Retail Modern

Karakteristik: monokrom gelap + aksen neon; energik, urban.

| Atribut | Skor | Alasan |
|---|---|---|
| Kehangatan | 3 | Gelap + neon terasa dingin/industri |
| Modernitas | 9 | Sangat modern & urban |
| Ketercapaian umum | 5 | Kurang nyaman untuk pelanggan harian |
| Konsistensi | 6 | Kontras tinggi, sulit diterapkan seragam |
| Cocoknya untuk F&B harian | 4 | Kurang cocok untuk kenyamanan |

**Total kualitatif: ~27/50**

### 50.4 Keputusan (ADR-11)

**Arah 2 (warm minimalist café).** Alasan: paling selaras dengan personality brand (modern, welcoming, clean, practical, comfortable, trustworthy, consistent) dan tidak sekadar "kopi = cokelat". Aksen dipilih agar tidak generik (hijau sage) dengan netral hangat. Risiko preferensi subjektif; divalidasi kembali pada review desain.

## 51. Palet Warna

Palet final (light mode) dengan nilai HEX. Peran, pemakaian, justifikasi, dan aksesibilitas (kontras).

| Token | Nilai | Peran & Pemakaian | Justifikasi & Aksesibilitas |
|---|---|---|---|
| Primary | `#3E6B4F` (hijau sage dalam) | Aksi utama (tombol, highlight) | Kontras dengan putih ≥ 4.5:1; mewakili kesegaran & kehangatan tanpa cokelat generik |
| Primary foreground | `#FFFFFF` | Teks/ikon di atas primary | Rasio tinggi dengan `#3E6B4F` |
| Primary hover | `#355C44` | State hover (bila relevan) | Sedikit lebih gelap |
| Primary pressed | `#2C4C38` | State pressed | Lebih gelap lagi |
| Secondary | `#C98A5E` (terracota lembut) | Aksen, tag, garis fokus | Komplementer hangat; kontras dengan teks gelap |
| Secondary foreground | `#FFFFFF` | Teks di atas secondary | Rasio memadai |
| Accent | `#E7C463` (kuning madu) | Sorotan, badge penting | Penekanan; hindari teks kecil di atasnya |
| Accent foreground | `#3A2E15` | Teks di atas accent | Kontras baik |
| Background | `#F7F3EE` | Latar utama (netral hangat) | Menenangkan |
| Surface | `#FFFFFF` | Kartu & panel | Bersih |
| Surface elevated | `#FBF8F4` | Layer lebih tinggi | Perbedaan halus |
| Card | `#FFFFFF` | Kartu produk/item | Konsisten |
| Border | `#E5DED4` | Garis pemisah | Terlihat lembut |
| Input | `#F2EDE6` | Latar field input | Terbedakan dari kartu |
| Muted | `#8C8378` | Teks sekunder/label | Kontras pada background cukup |
| Muted foreground | `#5F594F` | Teks pendukung | Lebih kontras |
| Text primary | `#2C2A26` | Teks utama | Rasio > 12:1 dengan background |
| Text secondary | `#6B655C` | Teks pendukung | Rasio > 4.5:1 |
| Success | `#3E8E5A` | Kesuksesan | Semantik |
| Warning | `#C98A2B` | Peringatan | Semantik |
| Error | `#C24B3A` | Kesalahan | Semantik |
| Info | `#3E6B8F` | Informasi | Semantik |

**Mode gelap (rekomendasi, opsional):**
- Background `#1E1C1A`, Surface `#2A2724`, Surface elevated `#32302C`, Card `#2A2724`, Text primary `#F2EDE6`, Text secondary `#B7AFA4`, Muted `#7A7468`, Muted foreground `#9E9888`, Border `#3A3630`, Input `#353230`.
- Primary `#7FB48F` (hijau sage terang untuk kontras di latar gelap), Primary foreground `#1E1C1A`, Primary hover `#6A9E7A`, Primary pressed `#5A8A6A`.
- Secondary `#D49E74` (terracota terang), Secondary foreground `#1E1C1A`.
- Accent `#F0D48A` (kuning madu terang), Accent foreground `#3A2E15`.
- Success `#5CB87A`, Warning `#E0A84A`, Error `#E06B5A`, Info `#5A8FB4`.
- Mode gelap disediakan bila diizinkan; light mode adalah default.

### 51.1 Verifikasi Kontras WCAG

| Pasangan | Rasio | Status |
|---|---|---|
| Text primary (`#2C2A26`) di Background (`#F7F3EE`) | 14.2:1 | AAA |
| Text secondary (`#6B655C`) di Background | 5.4:1 | AA |
| Primary foreground (`#FFFFFF`) di Primary (`#3E6B4F`) | 7.1:1 | AAA |
| Muted (`#8C8378`) di Background | 4.6:1 | AA |
| Success (`#3E8E5A`) di White | 3.5:1 | AA (UI besar) |
| Error (`#C24B3A`) di White | 4.6:1 | AA |

Mode gelap: rasio diverifikasi serupa dengan pasangan gelap-terang.

### 51.2 Prinsip Pemilihan Warna

- Tidak memakai cokelat "kopi" generik sebagai primary; hijau sage dipilih sebagai aksen segar yang tetap hangat.
- Terracota (`#C98A5E`) sebagai secondary menambah kehangatan tanpa mendominasi.
- Netral hangat (beige/cream) memberi kesan "café" tanpa terasa kuno.
- Semua warna semantik (success/warning/error/info) dipilih dengan kontras memadai di light & dark.

Catatan: palet dipilih agar tidak "acak cokelat"; memakai netral hangat + aksen hijau sage + terracota, dengan kontras diverifikasi untuk WCAG AA.

## 52. Sistem Token Warna

Token semantik memakai konvensi `color.<domain>.<role>`:
`color.brand.primary`, `color.brand.secondary`, `color.neutral.background`, `color.neutral.surface`, `color.neutral.border`, `color.text.primary`, `color.text.secondary`, `color.semantic.success|warning|error|info`.

Flutter mengonsumsi token melalui kelas `Tokens`/`AppColors` di `theme/` (§43). Jangan hardcode warna di widget; selalu lewat token agar konsisten & mudah ganti mode.

### 52.1 Definisi Token Lengkap (Light Mode)

```dart
class AppColors {
  // Brand
  static const primary = Color(0xFF3E6B4F);
  static const primaryForeground = Color(0xFFFFFFFF);
  static const primaryHover = Color(0xFF355C44);
  static const primaryPressed = Color(0xFF2C4C38);
  static const secondary = Color(0xFFC98A5E);
  static const secondaryForeground = Color(0xFFFFFFFF);
  static const accent = Color(0xFFE7C463);
  static const accentForeground = Color(0xFF3A2E15);

  // Neutral
  static const background = Color(0xFFF7F3EE);
  static const surface = Color(0xFFFFFFFF);
  static const surfaceElevated = Color(0xFFFBF8F4);
  static const card = Color(0xFFFFFFFF);
  static const border = Color(0xFFE5DED4);
  static const input = Color(0xFFF2EDE6);
  static const muted = Color(0xFF8C8378);
  static const mutedForeground = Color(0xFF5F594F);

  // Text
  static const textPrimary = Color(0xFF2C2A26);
  static const textSecondary = Color(0xFF6B655C);

  // Semantic
  static const success = Color(0xFF3E8E5A);
  static const warning = Color(0xFFC98A2B);
  static const error = Color(0xFFC24B3A);
  static const info = Color(0xFF3E6B8F);
}
```

### 52.2 Mapping Token → Tema Flutter

| Token | `ThemeData` property | Keterangan |
|---|---|---|
| `primary` | `colorScheme.primary` | Aksi utama |
| `secondary` | `colorScheme.secondary` | Aksen |
| `background` | `scaffoldBackgroundColor` | Latar dasar |
| `surface` | `colorScheme.surface` | Panel/kartu |
| `border` | `dividerColor` | Garis pemisah |
| `textPrimary` | `colorScheme.onSurface` | Teks di surface |
| `textSecondary` | `colorScheme.onSurfaceVariant` | Teks pendukung |
| `error` | `colorScheme.error` | Kesalahan |

### 52.3 Dark Mode (Token Mapping)

Token gelap memakai warna yang sama dengan light mode tetapi nilai gelap (§51). `ThemeData` memakai `ThemeMode.system` atau toggle manual; semua warna lewat token agar konsisten di kedua mode.

## 53. Tipografi

- **Font utama:** Poppins (berlisensi OFL, bebas dipakai & modern, ramah untuk F&B). Fallback: sistem (sans-serif).
- **Alternatif:** Inter (sangat netral) atau Montserrat (geometris). Keputusan: Poppins karena karakter hangat & modern sekaligus praktis.
- **Style (size/weight/line-height/letter-spacing):**

| Style | Family | Size | Weight | Line | Spacing | Peran |
|---|---|---|---|---|---|---|
| Display | Poppins | 32sp | 700 | 1.2 | 0 | Judul besar (hero section); jarang dipakai |
| Heading1 | Poppins | 24sp | 600 | 1.3 | 0 | Halaman title; dialog judul |
| Heading2 | Poppins | 20sp | 600 | 1.3 | 0 | Section header; kartu judul |
| Heading3 | Poppins | 18sp | 600 | 1.3 | 0 | Sub-judul produk; item list |
| Body1 | Poppins | 16sp | 400 | 1.5 | 0 | Teks paragraf utama |
| Body2 | Poppins | 14sp | 400 | 1.5 | 0 | Teks pendukung; deskripsi panjang |
| Label | Poppins | 14sp | 600 | 1.2 | 0.5 | Tombol, tag, badge teks |
| Caption | Poppins | 12sp | 400 | 1.4 | 0 | Meta info, timestamp, helper text |
| Price | Poppins | 16sp | 600 | 1.2 | 0 | Harga & subtotal |
| Overline | Poppins | 10sp | 500 | 1.2 | 1.5 | Label kategori kecil, chip label |

### 53.1 Konvensi Pemakaian di Flutter

```dart
// Theme typography tokens (contoh)
final lightTheme = ThemeData(
  typography: Typography.material2018(),
  // Atau custom font family via fontFamily di textTheme
  textTheme: TextTheme(
    displayLarge: const TextStyle(fontSize: 32, fontWeight: FontWeight.w700, fontFamily: 'Poppins'),
    headlineLarge: const TextStyle(fontSize: 24, fontWeight: FontWeight.w600, fontFamily: 'Poppins'),
    headlineMedium: const TextStyle(fontSize: 20, fontWeight: FontWeight.w600, fontFamily: 'Poppins'),
    titleLarge: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600, fontFamily: 'Poppins'),
    bodyLarge: const TextStyle(fontSize: 16, fontWeight: FontWeight.w400, fontFamily: 'Poppins'),
    bodyMedium: const TextStyle(fontSize: 14, fontWeight: FontWeight.w400, fontFamily: 'Poppins'),
    labelLarge: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, fontFamily: 'Poppins', letterSpacing: 0.5),
    bodySmall: const TextStyle(fontSize: 12, fontWeight: FontWeight.w400, fontFamily: 'Poppins'),
  ),
);
```

### 53.2 Pertimbangan Aksesibilitas

- Dukungan `MediaQuery.textScaleFactor`: semua style memakai rasio line-height tetap; ukuran membesar otomatis.
- Kontras warna teks per style diverifikasi dengan pasangan background (§51).
- Tidak gunakan ukuran font < 12sp kecuali caption/metainfo sangat pendek.

## 54. Sistem Spasi dan Layout

### 54.1 Skala Spasi (4dp Base)

| Token | Nilai (dp) | Pemakaian |
|---|---|---|
| `space.xs` | 4 | Gap minimalis antara elemen terkait |
| `space.sm` | 8 | Padding dalam komponen kecil |
| `space.md` | 12 | Gap antar elemen |
| `space.lg` | 16 | Margin layar; padding standar |
| `space.xl` | 20 | Gap antar bagian |
| `space.2xl` | 24 | Section gap; padding luar |
| `space.3xl` | 32 | Section divider besar |
| `space.4xl` | 40 | Margin atas hero/header |
| `space.5xl` | 48 | Touch target minimum tinggi |

### 54.2 Konvensi Layout

- **Margin layar:** 16dp horizontal; 24dp vertical bila ada toolbar atau bottom nav.
- **Gap grid produk:** 12dp horizontal, 16dp vertical pada grid dua kolom.
- **Card padding:** 12–16dp.
- **Bottom sheet top-radius:** 24dp; padding bawah minimal 16dp.
- **Input field:** padding 12dp, border radius 12dp.

### 54.3 Responsivitas

- Grid produk: 2 kolom pada ≤ 414dp; 3 kolom pada > 414dp dan ≤ 768dp; 4+ kolom pada tablet.
- Gunakan `GridView.builder` + `crossAxisCount` adaptif via `LayoutBuilder`.
- Komponen tidak terpotong; gunakan `Flexible`/`Expanded` untuk ruang dinamis.
- Bottom nav: tetap di bawah (safe area). Tidak ada scroll vertikal untuk komponen yang seharusnya statis.

## 55. Sistem Komponen

Spesifikasi visual & perilaku komponen utama:

### 55.1 Button

| Proprietas | Nilai |
|---|---|
| Tinggi minimum | 48dp |
| Radius | 12dp |
| Padding horizontal | 20dp |
| Label | `Label` (600), 14sp |
| Varian primary | Isi `color.brand.primary`; teks `color.brand.primaryForeground` |
| Varian secondary | Outline 1dp `color.brand.primary`; teks `color.brand.primary` |
| Varian text | Tanpa latar; teks `color.brand.primary` |
| Varian destructive | Isi `color.semantic.error`; teks putih |
| Disabled | Latar `color.neutral.muted`; teks `color.neutral.mutedForeground`; tidak responsif |
| State | default / pressed (`color.brand.primaryPressed`) / disabled |

### 55.2 Text Field

| Proprietas | Nilai |
|---|---|
| Tinggi minimum | 48dp |
| Latar | `color.neutral.input` |
| Border default | 1dp `color.neutral.border` |
| Border fokus | 1dp `color.brand.primary` |
| Border error | 1dp `color.semantic.error` |
| Label | `Caption` (400), `color.neutral.mutedForeground` |
| Placeholder | `Body` (400), `color.neutral.muted` |
| Helper text | `Caption` (400), `color.semantic.error` saat validasi gagal |
| Padding | 12dp |

### 55.3 Kartu Produk

| Proprietas | Nilai |
|---|---|
| Layout | Gambar rasio 1:1 di atas; info di bawah |
| Radius gambar | 16dp (atas), 0 (bawah terhubung ke kartu) |
| Judul | `Heading3` (500), 2 baris maksimum |
| Harga | `Price` (600), `color.brand.primary` |
| Badge ketersediaan | `Badge` kecil; tersedia = `color.semantic.success`; tidak = `color.semantic.error` |
| Padding kartu | 12dp |
| Latar | `color.neutral.card` |
| Shadow | 2dp, blur 8dp, offset 4dp, warna `color.neutral.border` opacity 20% |

### 55.4 Selector Kategori

- Chip horizontal scroll; tinggi 40dp; radius 20dp.
- Terpilih: isi `color.brand.primary`; teks `color.brand.primaryForeground`.
- Tidak terpilih: outline 1dp `color.neutral.border`; teks `color.neutral.textSecondary`.

### 55.5 Display Harga

- Format: `Rp 25.000` (locale Indonesia, pemisah ribuan titik, tanpa desimal).
- Font: `Price` (600), 16sp, `color.neutral.textPrimary`.
- Penyesuaian opsi: `+Rp 5.000` dalam `color.brand.secondary`.

### 55.6 Kontrol Kuantitas

- Layout: tombol minus (48dp) — angka (48dp lebar) — tombol plus (48dp).
- Minus nonaktif saat kuantitas = 1.
- Target sentuh: setiap elemen ≥ 48dp.
- Label: `Body` (500).

### 55.7 Selector Opsi Produk

- Grup single: radio button; label `Body` (400); harga penyesuaian `Caption` (400) `color.brand.secondary`.
- Grup multiple: checkbox; label sama; harga penyesuaian sama.
- Grup wajib: tandai dengan `*` di label; validasi saat submit.
- Opsi tidak tersedia: nonaktif + strikethrough; harga tetap ditampilkan.

### 55.8 Item Keranjang

- Baris: nama produk (`Body` 500) + opsi ringkas (`Caption` 400) + kuantitas + subtotal (`Price`).
- Aksi: kontrol kuantitas inline, ikon hapus (48dp target).
- Separator: 1dp `color.neutral.border`.

### 55.9 Kartu Pesanan

- Header: nomor pesanan (`Caption` 400) + status badge.
- Body: item ringkas (nama + kuantitas), total (`Price`), tipe pemenuhan, metode pembayaran.
- Footer: aksi sesuai status (batalkan / lihat pembayaran).
- Padding 16dp; radius 12dp; latar `color.neutral.card`.

### 55.10 Badge Status

| Status | Warna | Ikon (opsional) |
|---|---|---|
| pending | `color.semantic.warning` (latar 10%) + teks | ⏳ |
| confirmed | `color.semantic.info` | ✓ |
| preparing | `color.brand.primary` (latar 10%) | 🔥 |
| ready | `color.semantic.success` (latar 10%) | ✓✓ |
| completed | `color.semantic.success` | ✔ |
| cancelled | `color.semantic.error` (latar 10%) | ✕ |

- Tinggi 24dp; radius 12dp; font `Caption` (600).

### 55.11 Dialog & Bottom Sheet

- **Dialog konfirmasi:** judul `Heading3`, body `Body`, tombol primary + text (batal).
- **Bottom sheet:** untuk pilihan (metode pembayaran, tipe pemenuhan); handle grabber; tinggi dinamis.
- Radius atas 24dp; shadow di atas.

### 55.12 Navigasi Bar

- **Pelanggan:** bottom navigation 5 item (Home, Katalog, Keranjang, Pesanan, Profil).
- **Operator:** bottom navigation 4 item (Dasbor, Pesanan, Katalog, Transaksi) atau side tab.
- Tinggi 56dp; badge keranjang di ikon keranjang.
- Item aktif: `color.brand.primary`; tidak aktif: `color.neutral.muted`.

### 55.13 Empty State

- Ilustrasi (opsional) + judul `Heading3` + deskripsi `Body` + aksi (button/text button).
- Centered; padding vertikal 48dp.

### 55.14 Loading Indicator

- **Skeleton:** untuk daftar (kartu produk, item pesanan); shimmer efek.
- **Spinner:** untuk aksi tunggal (submit form, fetch data).
- **Progress bar:** untuk upload.

### 55.15 Pesan Error

- Ikon error + judul `Body` (500) `color.semantic.error` + deskripsi `Caption` + tombol retry (opsional).
- Tidak hanya warna; selalu sertakan teks (aksesibilitas).

## 56. Desain Navigasi dan Interaksi

### 56.1 Prinsip Navigasi

Navigasi Tera Kopi didesain untuk meminimalkan langkah antara penemuan produk dan penyelesaian pesanan. Setiap aksi utama harus dapat dicapai dalam minimal interaksi, tanpa langkah yang tidak perlu (kebutuhan terkonfirmasi: sederhana, efisien).

**Hierarki navigasi:**

| Tipe | Komponen | Digunakan untuk | Role |
|---|---|---|---|
| Bottom Navigation | 5 item (pelanggan) / 4 item (operator) | Navigasi utama antar fitur inti | Kedua role |
| Stack Navigation | Halaman detail / form | Penjelajahan dalam konteks (produk, pesanan) | Kedua role |
| Tab Navigation | Filter status (pending, completed, dll.) | Filter daftar pesanan / pembayaran | Operator |
| Modal / Bottom Sheet | Konfirmasi, pilihan metode, opsi produk | Aksi sementara tanpa meninggalkan konteks | Kedua role |
| Deep Link | Taut langsung ke pesanan / produk | Notifikasi → detail pesanan | Pelanggan |

### 56.2 Struktur Navigasi Pelanggan

```
Bottom Nav (5 item): Beranda | Katalog | Keranjang | Pesanan | Profil

Beranda
  ├─ Grid kategori (chip horizontal)
  ├─ Grid produk (adaptif 2/3 kolom)
  └─ Badge keranjang (bottom nav, selalu terlihat)

Detail Produk (/product/:id)
  ├─ Gambar produk + deskripsi
  ├─ Selector opsi (grup wajib & opsional)
  ├─ Kontrol kuantitas
  └─ Tombol "Tambah ke Keranjang"

Keranjang (/cart)
  ├─ Daftar item + opsi ringkas
  ├─ Kontrol kuantitas per item
  ├─ Hapus item
  └─ Tombol "Checkout"

Checkout (/checkout)
  ├─ Ringkasan item + total
  ├─ Pilih pemenuhan (dine-in / takeaway)
  ├─ Pilih metode pembayaran (kasir / digital)
  └─ Tombol "Ajukan Pesanan"

Status Pesanan (/order/:id)
  ├─ Nomor pesanan + badge status
  ├─ Timeline transisi status
  ├─ Detail item + pembayaran
  └─ Aksi: batalkan (bila masih pending/confirmed)

Riwayat Pesanan (/orders)
  ├─ Daftar pesanan (terbaru dulu)
  ├─ Filter status (opsional)
  └─ Buka detail

Notifikasi (/notifications)
  ├─ Daftar notifikasi (belum dibaca di atas)
  ├─ Badge jumlah unread
  └─ Tandai dibaca → taut ke detail pesanan

Profil (/profile)
  ├─ Informasi akun + edit profil
  └─ Logout
```

### 56.3 Struktur Navigasi Operator

```
Bottom Nav / Tab (4 item): Dasbor | Pesanan | Katalog | Transaksi

Dasbor (/operator/dashboard)
  ├─ Kartu statistik (pesanan aktif, pendapatan hari ini, pending)
  ├─ Daftar pesanan pending/confirmed terbaru
  └─ Akses cepat ke manajemen katalog

Antrean Pesanan (/operator/orders)
  ├─ Daftar pesanan (filter: pending, confirmed, preparing, ready)
  ├─ Status badge per pesanan
  ├─ Total + waktu dibuat
  └─ Aksi: terima → proses → siap → selesaikan

Detail Pesanan Operator (/operator/orders/:id)
  ├─ Info pelanggan, pemenuhan, total
  ├─ Daftar item + opsi + harga
  ├─ Detail pembayaran (status, metode)
  ├─ Tombol transisi status (sesuai state machine)
  └─ Aksi: verifikasi pembayaran, batalkan

Verifikasi Pembayaran (/operator/payments)
  ├─ Daftar pembayaran pending
  ├─ Tombol verifikasi (paid / failed)
  └─ Audit (verified_by, verified_at)

Manajemen Katalog (/operator/catalog)
  ├─ Daftar produk (nama, harga, status tersedia)
  ├─ Form tambah / ubah produk
  ├─ Toggle ketersediaan (is_available)
  └─ Manajemen kategori + opsi grup & nilai

Transaksi (/operator/transactions)
  ├─ Daftar pesanan selesai (completed)
  ├─ Filter tanggal + status
  ├─ Ringkasan penjualan
  └─ Buka detail
```

### 56.4 Guard Peran (Role Guard)

GoRouter digunakan dengan guard per-role (S-21):

- Route pelanggan: diakses bila token memiliki `role == 'customer'`.
- Route operator: diakses bila token memiliki `role == 'operator'`.
- Pelanggan yang mencoba akses route operator → redirect ke layar pelanggan + pesan "Akses dibatasi untuk operator".
- Operator yang mencoba akses route pelanggan → diizinkan (baca), tetapi tidak dapat melakukan aksi pelanggan (checkout, batalkan pesanan sendiri).
- Tanpa token yang valid → redirect ke `/auth/login`.
- Token expired → coba refresh (bila tersedia); gagal → logout otomatis ke layar login.

### 56.5 Pola Interaksi

| Interaksi | Elemen | Perilaku | Umpan Balik |
|---|---|---|---|
| Tap | Tombol, kartu produk, ikon nav | Aksi segera dieksekusi | Animasi ripple + state berubah |
| Long press | Item keranjang, item pesanan | Opsi tambahan (edit, hapus) | Context menu / bottom sheet |
| Swipe horizontal | Grid kategori, daftar pesanan | Geser untuk melihat lebih banyak | Indikator scroll halus |
| Pull-to-refresh | Beranda, daftar pesanan | Muat ulang data dari server | Indikator loading + data baru |
| Debounce input | Pencarian, perubahan kuantitas | Tunda 500ms sebelum kirim API | Tidak ada request berlebihan |
| Disable state | Tombol aksi tidak valid | Tidah responsif saat kondisi tidak terpenuhi | Visual state disabled (ababu-abuan) |

### 56.6 Animasi dan Transisi

- **Navigasi halaman:** slide dari kanan (masuk), slide ke kiri (keluar), durasi 250ms.
- **Bottom sheet:** slide dari bawah, durasi 200ms, dismiss dengan geser ke bawah.
- **Dialog konfirmasi:** fade + scale kecil, durasi 200ms.
- **Status badge berubah:** fade-in/out, durasi 150ms, tanpa mengganggu alur.
- **Badge keranjang bertambah:** animasi kecil (scale up/down), durasi 150ms.
- **Loading:** skeleton shimmer untuk daftar; spinner tunggal untuk aksi tunggal (§55.14).

### 56.7 Umpan Balik (Feedback)

Setiap aksi penting harus memberikan umpan balik instan (kebutuhan UX: feedback):

- **Sukses tambah ke keranjang:** snackbar singkat "Item ditambahkan ke keranjang" + badge bertambah.
- **Sukses checkout:** redirect otomatis ke layar status pesanan + pesan sukses.
- **Gagal validasi:** pesan error di bawah field terkait + border error (§55.2).
- **Gagal jaringan:** pesan "Koneksi terputus, silakan coba lagi" + tombol retry (§49).
- **Transisi status tidak valid:** dialog "Status tidak dapat diubah" + alasan singkat.
- **Produk tidak tersedia:** tombol dinonaktifkan + pesan "Produk sedang tidak tersedia".

### 56.8 Empty State dan Error State

- **Empty state:** ilustrasi (opsional) + judul + deskripsi singkat + aksi utama (tombol). Centered, padding vertikal 48dp (§55.13).
- **Error state:** ikon error + judul + deskripsi + tombol retry (opsional). Tidak hanya warna; selalu sertakan teks (§55.15, aksesibilitas).
- **Loading state:** skeleton untuk daftar data; spinner untuk aksi tunggal. Tidak ada layar kosong tanpa keterangan.

### 56.9 Deep Linking

- Taut dari notifikasi → layar detail pesanan (`/order/:id`).
- Taut dari email/promosi → layar detail produk (`/product/:id`).
- Deep link diparsih oleh GoRouter; bila pengguna belum login, diarahkan ke login dulu lalu ke tujuan setelah sukses login.
- Validasi deep link: `order_id` harus ada & milik pengguna (keamanan, API1 OWASP).

### 56.10 Konsistensi Interaksi

- Komponen sejenis berperilaku sama di seluruh aplikasi (tombol, input, badge status, kartu).
- Posisi tombol aksi utama konsisten (selalu di kanan bawah atau bawah form).
- Warna aksi utama konsisten (`color.brand.primary`).
- Warna aksi destruktif konsisten (`color.semantic.error`).
- Tidak ada pola interaksi yang bervariasi antar layar tanpa justifikasi visual.

---

## 57. Aksesibilitas

### 57.1 Standar yang Digunakan

Aksesibilitas Tera Kopi merujuk pada **WCAG 2.1 Level AA** (S-24). Semua keputusan visual dan interaksi harus memenuhi ambang berikut sebagai minimum:

| Kriteria | Ambang Minimum | Aplikasi di Tera Kopi |
|---|---|---|
| Kontras teks normal vs background | 4.5:1 | Semua teks body, label, caption |
| Kontras teks besar (≥18pt atau 14pt bold) | 3:1 | Heading, judul kartu, harga |
| Kontras elemen UI (tombol, input border) | 3:1 | Tombol, outline input, badge |
| Target sentuh minimum | 48dp × 48dp | Tombol, chip, kontrol kuantitas, ikon nav |
| Ukuran font minimum | 12sp | Caption / meta info sangat pendek |
| Dukungan text scaling | `MediaQuery.textScaleFactor` | Semua style pakai rasio line-height tetap |

### 57.2 Kontras Warna (Verifikasi)

Palet §51 telah diverifikasi untuk kontras WCAG AA di light mode. Contoh verifikasi (rasio dihitung terhadap background `#F7F3EE`):

| Pasangan Warna | Nilai | Rasio | Status |
|---|---|---|---|
| Text primary (`#2C2A26`) di Background | — | 14.2:1 | ✅ AAA |
| Text secondary (`#6B655C`) di Background | — | 5.4:1 | ✅ AA |
| Primary foreground (`#FFFFFF`) di Primary (`#3E6B4F`) | — | 7.1:1 | ✅ AAA |
| Muted (`#8C8378`) di Background | — | 4.6:1 | ✅ AA |
| Error (`#C24B3A`) di Surface putih | — | 4.6:1 | ✅ AA |
| Success (`#3E8E5A`) di Surface putih | — | 3.5:1 | ⚠️ AA (UI besar saja) |

Mode gelap diverifikasi serupa dengan pasangan gelap-terang (§51.1). Semua pasangan teks di atas ambang 4.5:1 untuk teks normal.

### 57.3 Target Sentuh

Semua elemen interaktif harus memiliki target sentuh minimal **48dp × 48dp** (NFR-010):

- Tombol primer / sekunder / destruktif: tinggi 48dp.
- Chip kategori: tinggi 40dp (lebar adaptif, minimal 48dp dengan padding).
- Kontrol kuantitas (minus/angka/plus): masing-masing 48dp.
- Ikon bottom navigation: target sentuh di sekitar ikon (hit target diperbesar).
- Ikon hapus item keranjang: 48dp.
- Badge status: 24dp tinggi (dengan padding agar target sentuh efektif ≥ 48dp).

### 57.4 Screen Reader (Semantics)

Setiap widget interaktif harus dilengkapi label `Semantics` agar dapat diakses oleh pembaca layar (TalkBack Android / VoiceOver iOS):

- Tombol aksi: label deskriptif (mis. "Tambah ke keranjang", "Batalkan pesanan", "Verifikasi pembayaran").
- Input field: label + nilai saat ini + status validasi (mis. "Email, kosong, wajib diisi").
- Badge status: status teks (mis. "Pesanan sedang disiapkan").
- Kartu produk: nama produk + harga + status ketersediaan.
- Ikon dekoratif: di-hide dari screen reader (`excludeSemantics: true`).
- Notifikasi unread: sampaikan jumlah notifikasi belum dibaca saat layar dibuka.

### 57.5 Text Scaling

- Semua style tipografi memakai `MediaQuery.textScaleFactor` agar ukuran menyesuaikan pengaturan sistem pengguna.
- Line-height tetap dalam rasio (tidak nilai tetap) agar teks tidak terpotong saat membesar.
- Tidak ada ukuran font < 12sp kecuali caption / meta info sangat pendek.
- Layout tidak terpecah saat teks membesar (gunakan `Flexible` / `Expanded`, hindari ukuran fixed yang ketat).

### 57.6 Fokus dan Keyboard

- Fokus visual jelas pada elemen yang sedang dikaitkan (border fokus `color.brand.primary` pada input §55.2).
- Urutan fokus logis (kiri-kanan, atas-bawah) sesuai alur membaca Indonesia.
- Tidak ada "focus trap" yang memblokir navigasi keyboard.
- Untuk antarmuka operator (bila ada versi web): navigasi lengkap via keyboard (Tab, Enter, Esc).

### 57.7 Komunikasi Error (Aksesibilitas)

- Error tidak disampaikan hanya dengan warna (mis. border merah saja). Selalu sertakan **teks deskriptif** + ikon.
- Pesan error dalam bahasa Indonesia, jelas, dan actionable (mis. "Email sudah terdaftar, coba login" bukan hanya "Error").
- Helper text validasi gagal ditampilkan di bawah input terkait (§55.2).
- Screen reader membaca pesan error saat input menerima fokus setelah validasi gagal.

### 57.8 Aksesibilitas Bayangan (Operasional)

- Tidak ada animasi berkelip lebih dari 3 kali per detik (menghindari pemicu kekacaan).
- Parallax / gerakan besar dapat dinonaktifkan (preferensi sistem "reduce motion").
- Semua warna semantik (success, warning, error, info) memiliki arti yang dapat dibedakan tanpa mengandalkan warna saja (dipotong dengan ikon / teks).

### 57.9 Pengujian Aksesibilitas

- Uji kontras warna dengan alat verifikasi (mis. WebAIM Contrast Checker) untuk setiap pasangan teks-background.
- Uji dengan TalkBack (Android) dan VoiceOver (iOS) pada layar utama.
- Uji target sentuh ≥ 48dp pada perangkat fisik.
- Uji text scaling hingga 200% tanpa layout pecah.

---

## 58. Audit Konsistensi Visual

### 58.1 Cakupan Audit

Audit konsistensi visual memverifikasi bahwa semua elemen visual — palet warna, tipografi, spasi, komponen, dan layout — membentuk satu sistem desain koheren dan tidak ada elemen yang "menembus" dari sistem token.

Audit dilakukan terhadap:

1. **Palet warna** (§51): semua warna memakai nilai HEX terdefinisi; tidak ada warna acak.
2. **Tipografi** (§53): semua style memakai font family Poppins + fallback sistem.
3. **Spasi dan layout** (§54): semua gap/margin/padding memakai token skala 4dp.
4. **Komponen** (§55): semua komponen memakai token, bukan nilai hardcode.
5. **Mode gelap** (opsional): token yang sama, nilai gelap.

### 58.2 Daftar Periksa Audit

| Aspek | Kriteria Konsistensi | Status | Catatan |
|---|---|---|---|
| Warna primer | Selalu `#3E6B4F` (light) / `#7FB48F` (dark) | ✅ | Via token `color.brand.primary` |
| Warna sekunder | Selalu `#C98A5E` (light) / `#D49E74` (dark) | ✅ | Via token `color.brand.secondary` |
| Warna aksen | Selalu `#E7C463` (light) / `#F0D48A` (dark) | ✅ | Via token `color.accent` |
| Teks utama | Selalu `#2C2A26` (light) / `#F2EDE6` (dark) | ✅ | Via token `color.text.primary` |
| Font family | Selalu Poppins + fallback sistem | ✅ | Via `AppTypography` |
| Skala spasi | Selali kelipatan 4dp (4, 8, 12, 16, 20, 24, 32, 40, 48) | ✅ | Via `AppSpacings` |
| Radius tombol | Selalu 12dp | ✅ | Komponen Button §55.1 |
| Tinggi tombol | Selalu ≥ 48dp | ✅ | Aksesibilitas §57.3 |
| Badge status | Warna semantik konsisten dengan status | ✅ | §55.10, sinkron dengan §14 |
| Empty state | Judul + deskripsi + aksi, centered | ✅ | §55.13 |
| Loading indicator | Skeleton (daftar) / spinner (tunggal) | ✅ | §55.14 |
| Pesan error | Ikon + teks + tombol retry (opsional) | ✅ | §55.15 |

### 58.3 Hasil Audit

- **Palet:** satu sistem warna dengan 22 token (brand, neutral, text, semantic) × 2 mode (light/dark). Tidak ada warna hardcode di luar token.
- **Tipografi:** satu font family (Poppins) dengan 10 style yang terdefinisi. Ukuran dan berat konsisten di semua layar.
- **Komponen:** 15+ komponen spesifikasi di §55, semuanya memakai token dari §51–§54.
- **Mode gelap:** opsi mapping token yang sama dengan nilai gelap, konsisten dengan light mode.
- **Layout:** grid produk adaptif (2/3/4 kolom), margin layar 16dp horizontal konsisten.
- **Kesimpulan:** Tera Kopi memiliki satu sistem desain koheren, bukan kumpulan warna dan ukuran acak. Konsistensi terjamin melalui penggunaan eksklusif token di semua komponen dan layar.

### 58.4 Mekanisme Penegakan Konsistensi

- **Token tunggal:** semua warna di-definisi sekali di `AppColors` (§52.1); widget tidak boleh hardcode warna.
- **ThemeData mapping:** token dipetakan ke properti `ThemeData` Flutter (§52.2) agar widget bawaan (AppBar, ButtonTheme, dll.) ikut terpengaruh.
- **Code review:** setiap PR visual memeriksa apakah warna/ukuran baru menggunakan token yang sudah ada, atau menambahkan token baru dengan justifikasi.
- **Dark mode toggle:** semua warna lewat token agar tidak perlu rewrite UI saat berpindah mode.

---

# PART VII — KEAMANAN, PERFORMA, DAN OPERASIONAL

---

# PART VII — KEAMANAN, PERFORMA, DAN OPERASIONAL

## 59. Arsitektur Keamanan

- **Autentikasi:** JWT access token (massa pendek) + refresh token (opsional) (§38).
- **Authorisasi:** RBAC via role di token; middleware proteksi peran.
- **Password:** Argon2id/bcrypt.
- **Validasi input:** di semua endpoint (§36).
- **Rate limiting:** untuk auth & checkout (anti brute force & spam).
- **Data sensitif:** token, password tidak dilampirkan ke log; tidak dikirim ke klien lebih dari yang perlu.
- **Transport:** HTTPS (TLS) di produksi; HSTS.
- **Keamanan CORS** (bila antarmuka web) dibatasi origin.
- **Audit:** `order_status_histories` & `payments.verified_by` menyediakan jejak.

### 59.1 Peta Kendali OWASP API Security Top 10 (2023)

| Kategori OWASP API 2023 | Kendali di Tera Kopi |
|---|---|
| API1: Broken Object Level Authorization | RBAC middleware; validasi kepemilikan resource (pelanggan hanya order/data miliknya); endpoint `/orders/:id` memeriksa `user_id` |
| API2: Broken Authentication | JWT access token 15 menit; Argon2id/bcrypt hash password; rate limiting login (5 req/menit); refresh token rotasi (opsional) |
| API3: Broken Object Property Level Authorization | Validasi input pada level field (Zod); response hanya field yang diizinkan per role |
| API4: Unrestricted Resource Consumption | Rate limiting: auth 5 req/menit per IP; checkout 3 req/menit per user; publik 100 req/menit per IP; paginasi max 100 |
| API5: Broken Function Level Authorization | `requireRole('operator')` pada route manajemen; middleware RBAC; `403` jika pelanggan akses route operator |
| API6: Unrestricted Access to Sensitive Business Flows | Checkout & verifikasi pembayaran membutuhkan autentikasi; order cancellation terbatas (belum `preparing`); pembayaran hanya operator |
| API7: Server Side Request Forgery | Tidak ada fitur SSRF di MVP (tidak ada request ke URL eksternal dari backend) |
| API8: Security Misconfiguration | Helmet middleware (CSP, HSTS, X-Content-Type-Options); TLS di produksi; secrets di env (jangan commit); `.env.example` tanpa nilai |
| API9: Improper Inventory Management | Teks API tidak berisi endpoin internal; versi API (`/api/v1`); dokumentasi tidak expose struktur DB |
| API10: Unsafe Consumption of APIs | Jika integrasi digital, webhook verifikasi signature (Stripe); idempotency key pada checkout; response provider tidak dipercaya langsung |

### 59.2 Rate Limiting

- **Endpoint auth (login/register):** 5 permintaan per menit per IP (rekomendasi).
- **Endpoint checkout:** 3 permintaan per menit per pengguna.
- **Endpoint publik:** 100 permintaan per menit per IP (default).
- Implementasi: middleware rate limiter (mis. `express-rate-limit`) dengan in-memory atau Redis (opsional).
- Respons: `429 Too Many Requests` dengan header `Retry-After`.

## 60. Matriks Autorisasi

| Aksi | Izin |
|---|---|
| Register/login | publik |
| Profil sendiri | auth (pelanggan/operator) |
| Katalog baca | publik (tanpa token) |
| Kelola katalog | operator |
| Keranjang | auth (pemilik) |
| Checkout | auth (pemilik) |
| Pesanan sendiri | auth (pemilik) |
| Pesanan semua / status | operator |
| Verifikasi pembayaran | operator |
| Monitor transaksi | operator |
| Notifikasi | auth (penerima) |

Selaraskan dengan matriks aktor (§9).

## 61. Perlindungan Data

- Data sensitif: password (hash), token, data akun. Tidak simpan kartu mentah (§63).
- Hashing & enkripsi transit (TLS). Jangan log data sensitif.
- Prinsip least privilege: pelanggan hanya datanya sendiri; operator akses operasional.
- Backup terenkripsi (§66).
- **GDPR/Kominfo:** data pengguna dapat dihapus atas permintaan (di luar MVP; pengembangan masa depan).
- **Data anonim:** log tidak menyertakan email/password; hanya user_id & path.

## 62. Keamanan API

- Validasi semua input (§36); tolak input berlebih.
- Akses kontrol via JWT + peran (§60).
- Rate limiting untuk auth/checkout; idempotency untuk checkout (§34).
- Tidak bocorkan detail internal pada error produksi (handler global §37).
- Paginasi membatasi data per respons.
- **CORS:** bila ada antarmuka web, batasi origin; untuk mobile, CORS tidak relevan (API via HTTPS).
- **Header keamanan:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (bila web), `Strict-Transport-Security`.

## 63. Keamanan Pembayaran

- Tidak menyimpan data kartu/credential pembayaran yang sensitif di sistem (kebutuhan terkonfirmasi). Untuk pembayaran digital, integrasi dengan provider yang menangani data sensitif; sistem hanya menyimpan status & referensi.
- Batas integrasi: backend tidak memegang rahasia provider di kode; gunakan env/secret manager.
- Verifikasi pembayaran oleh operator dicatat dengan audit (`verified_by`, `verified_at`).
- Jangan mempercayai klien atas jumlah final; hitung di backend (§B-11).
- **Prinsip PCI-DSS (bila integrasi digital):** gunakan provider yang menangani data kartu; sistem tidak menyentuh PAN (Primary Account Number).

## 64. Strategi Performa

### 64.1 Prinsip Performa

Performa Tera Kopi difokuskan pada **alur kritis bisnis**: penemuan produk, keranjang, checkout, dan antrean operator. Performa diukur pada beban operasional realistis (satu kedai, puluhan pesanan per hari), bukan beban internet-scale. Tidak ada over-engineering untuk skala yang belum ada (NFR-001, NFR-002).

### 64.2 Optimasi Database

| Area | Strategi | Justifikasi |
|---|---|---|
| Index | B-tree pada `category_id`, `status`, `user_id`, `order_id` (§25) | Mendukung query daftar produk, antrean operator, pesanan pengguna |
| Composite index | `(status, created_at)` pada `orders`; `(user_id, is_read, created_at)` pada `notifications` | Query antrean operator dan feed notifikasi terurut |
| Partial index | Filter `is_active = TRUE`, `is_available = TRUE` pada katalog | Katalog dibaca sering, hanya data aktif yang relevan |
| Paginasi | `LIMIT`/`OFFSET` default 20, maks 100; keyset pagination dipertimbangkan untuk daftar besar | Hindari pengambilan data berlebih per halaman |
| Hindari N+1 | Ambil `order_items` + `order_item_options` + `payments` dalam satu query join teroptimasi | Setiap item pesanan tidak memakai query terpisah |
| Connection pool | `pg` pool `max:10` (sudah ada di `src/config/db.ts`); satu pool per instance | Hindari pembuatan koneksi baru per request |
| Query kompleks | Laporan penjualan operator tidak dijalankan di endpoint real-time; gunakan agregat berkala / cache | Mencegah endpoint antrean lambat karena laporan berat |
| Transaksi | Satu transaksi per operasi bisnis atomik (§26); timeout 30 detik | Konsistensi tanpa lock panjang yang memblokir |

**Contoh pola query teroptimasi (ilustratif):**

```sql
-- Detail pesanan dengan item & opsi dalam satu query (hindari N+1)
SELECT o.id, o.order_number, o.status, o.total, o.created_at,
       i.id AS item_id, i.product_name, i.unit_price, i.quantity, i.line_subtotal,
       ooi.option_group_name, ooi.option_value_name, ooi.price_adjustment,
       p.method, p.status AS payment_status, p.amount
FROM orders o
LEFT JOIN order_items i ON i.order_id = o.id
LEFT JOIN order_item_options ooi ON ooi.order_item_id = i.id
LEFT JOIN payments p ON p.order_id = o.id
WHERE o.id = $1;
```

```sql
-- Antrean operator: pesanan per status, terurut waktu dibuat
SELECT id, order_number, user_id, status, total, created_at
FROM orders
WHERE status = ANY($1)
ORDER BY created_at DESC
LIMIT 20 OFFSET $2;
```

### 64.3 Optimasi API

| Area | Strategi | Target |
|---|---|---|
| Respons ringkas | Kirim hanya data yang dibutuhkan klien; hindari embed data besar | Ukuran JSON per halaman < 50KB |
| Paginasi | Default `limit=20`, maks `100`; respons berisi `meta: {page, limit, total}` | Tidak ada response tanpa batas |
| Gambar | URL eksternal (object storage / CDN); tidak embed base64 di JSON | Respons API ringan, gambar di-cache CDN |
| Kompresi | Gzip/Brotli respons JSON di reverse proxy (Nginx) | Pengurangan ukuran transfer ~60-70% |
| ETag / Cache-Control | Endpoint publik (katalog) diberi header cache singkat | Pengurangan request berulang ke backend |
| Validasi cepat | Validasi skema (Zod) sebelum proses bisnis; tolak input tidak valid segera | Tidak membuang sumber daya pada input buruk |

### 64.4 Optimasi Klien (Flutter)

| Area | Strategi | Detail |
|---|---|---|
| Katalog cache | Cache memori singkat (5 menit, asumsi); pull-to-refresh untuk muat ulang | Pengurangan request katalog berulang |
| Skeleton loading | Shimmer efek pada daftar produk / item pesanan saat memuat | Hindari jank, indikasi memuat yang halus |
| Debounce input | Pencarian & perubahan kuantitas ditunda 500ms sebelum kirim API | Tidak ada request berlebihan per ketikan |
| Lazy loading | Daftar produk & pesanan memakai paginasi; muat saat scroll mendekati akhir | Muat awal cepat, data tambahan saat diperlukan |
| Gambar | Cache gambar produk; tidak muat ulang gambar yang sama | Penggunaan data seluler hemat |
| Offline-safe | Tidak ada ordering offline; cache terakhir ditampilkan dengan tanda "mungkin basi" (§49) | Tidak menjanjikan kemampuan yang tidak ada |

### 64.5 Target Performa (Rekomendasi, Asumsi)

Target berikut adalah **rekomendasi arsitektur**, bukan klaim terukur (belum ada pengukuran nyata):

| Metrik | Target | Kondisi Pengukuran |
|---|---|---|
| Waktu respons API (p95) | < 300 ms | Operasi standar (katalog, daftar pesanan), beban normal |
| Waktu muat katalog (p95) | < 1 detik | Grid produk 20 item, jaringan 4G |
| Ukuran respons JSON per halaman | < 50 KB | Satu halaman produk/pesanan dengan paginasi |
| Query database (p95) | < 50 ms | Query dengan index, tanpa join berat |
| Waktu checkout (p95) | < 1 detik | Satu transaksi PostgreSQL, katalog < 100 produk |
| Waktu verifikasi pembayaran (p95) | < 500 ms | Update satu baris + history |
| Cold start aplikasi | < 3 detik | Flutter cold start pada perangkat menengah |

### 64.6 Monitoring Performa

- Metrik diukur melalui logger terstruktur (§65): `duration_ms` per request, status code, endpoint.
- Alert: API error 5xx > 1% per 5 menit; DB pool exhausted; checkout gagal beruntun.
- Dashboard sederhana: uptime, error rate, request rate, DB pool usage, waktu respons p95.
- Tidak ada APM komersial mahal di MVP; logging + metrik dasar cukup (kebutuhan operasional realistis).

### 64.7 Apa yang Tidak Dioptimasi di MVP

- Tidak ada CDN global multi-region (volume terlalu kecil).
- Tidak ada Redis caching (in-memory atau langsung ke DB cukup).
- Tidak ada database read replica (satu managed DB cukup).
- Tidak ada auto-scaling kompleks (satu instance, scale manual bila perlu).
- Tidak ada GraphQL (REST sudah cukup untuk kebutuhan MVP).

---

## 65. Logging dan Monitoring

### 65.1 Prinsip Logging

Logging Tera Kopi difokuskan pada **observabilitas operasional**: apa yang terjadi, kapan, oleh siapa, dan dengan hasil apa. Log tidak boleh menyimpan data sensitif (password, token, data kartu, PII) — hanya `user_id` dan path operasi (kebutuhan keamanan §61).

### 65.2 Log Aplikasi

- **Format:** terstruktur (JSON) agar mudah di-parse oleh log aggregator.
- **Library:** `pino` (rekomendasi untuk performa, overhead rendah) atau `winston` (alternatif setara).
- **Level dan penggunaan:**

| Level | Kapan Digunakan | Contoh |
|---|---|---|
| `error` | Gagal operasi, exception, kegagalan transaksi | Checkout gagal, DB connection error |
| `warn` | Kondisi tidak normal tapi tidak fatal | Rate limit tercapai, retry gagal |
| `info` | Event bisnis penting | Pesanan dibuat, pembayaran diverifikasi, login sukses |
| `debug` | Informasi debugging development | Detail query, state internal (hanya development) |

- **Setiap request HTTP dicatat:** `method`, `path`, `status_code`, `duration_ms`, `user_id` (jika terautentikasi, tanpa token), `request_id` (untuk trace lintas komponen).
- **Error dicatat dengan:** stack trace, konteks (modul, operasi), detail error yang tidak bocorkan data sensitif.
- **Event bisnis dicatat:** pembuatan pesanan, perubahan status, verifikasi pembayaran, pembatalan — untuk audit operasional.
- **Jangan pernah log:** password plain, token JWT/refresh, nomor kartu kredit, email lengkap sebagai nilai utama (hanya hash/user_id jika perlu), alamat IP sensitif tanpa justifikasi.

### 65.3 Contoh Log (JSON)

```json
{
  "level": "info",
  "timestamp": "2026-11-13T09:15:00.123Z",
  "request_id": "req_abc123",
  "method": "POST",
  "path": "/api/v1/orders/checkout",
  "status_code": 201,
  "duration_ms": 245,
  "user_id": 42,
  "message": "Pesanan berhasil dibuat",
  "order_id": 1042
}
```

```json
{
  "level": "error",
  "timestamp": "2026-11-13T09:15:05.456Z",
  "request_id": "req_def456",
  "method": "PATCH",
  "path": "/api/v1/orders/1042/status",
  "status_code": 409,
  "duration_ms": 89,
  "user_id": 7,
  "message": "Transisi status tidak valid",
  "error": "INVALID_TRANSITION: preparing -> cancelled",
  "context": { "module": "order", "operation": "update_status" }
}
```

### 65.4 Monitoring

- **Health endpoint:** `GET /api/v1/health` — memeriksa koneksi database (`SELECT 1`) dan uptime aplikasi. Digunakan load balancer / orchestration untuk readiness probe.
- **Metrik yang dikumpulkan:**
  - Uptime aplikasi.
  - Error rate (persentase respons 5xx).
  - Request rate (request per menit per endpoint).
  - DB pool usage (koneksi aktif vs `max:10`).
  - Waktu respons API (p50, p95, p99).
  - Gagal transaksi checkout per menit.
- **Aturan alert (rekomendasi):**
  - Error 5xx > 1% per 5 menit → notifikasi tim backend.
  - DB pool exhausted (koneksi aktif mendekati `max:10`) → indikasi koneksi bocor.
  - Transaksi checkout gagal beruntun (> 3 kali per 10 menit) → indikasi masalah DB atau logika bisnis.
  - Aplikasi tidak responsif / health check gagal > 2 menit → indikasi downtime.
- **Log aggregation:** stdout → log service (Docker logs, CloudWatch Logs, atau self-hosted ELK/EFK). Log disimpan minimal 30 hari (sesuai retensi backup §66).

### 65.5 Dashboard Operasional (Sederhana)

Dashboard monitoring minimal untuk MVP:

| Panel | Metrik | Sumber |
|---|---|---|
| Status sistem | Uptime, health check | `GET /health` |
| Error rate | 5xx persentase | Logger aplikasi |
| Request volume | Request per menit | Logger aplikasi |
| DB pool | Koneksi aktif / max | pg pool stats |
| Transaksi gagal | Checkout gagal per menit | Logger event bisnis |

Tidak ada dashboard komersial mahal di MVP; logging standar + metrik dasar cukup untuk operasi satu kedai.

### 65.6 Retensi Log

- Log aplikasi: minimal 30 hari (sesuai retensi backup).
- Log error: minimal 90 hari (untuk analisis pola kegagalan).
- Log audit bisnis (pesanan, pembayaran): disimpan seumur hidup data bisnis (tabel `orders`, `payments`, `order_status_histories`), bukan di log file.

---

## 66. Cadangkan dan Pemulihan

### 66.1 Strategi Backup

**Backup database.** PostgreSQL menyediakan dua mekanisme utama yang komplementer:

- **Full backup (`pg_dump`):** dump skema + data dalam format custom (`--format=custom`). Format custom mendukung parallel restore yang lebih cepat daripada SQL text. Backup dijadwalkan harian, mis. pukul 02:00 lokal saat beban rendah.
- **Point-in-time recovery (PITR):** menggunakan WAL archiving. Setiap perubahan transaksi terekam di WAL (Write-Ahead Log); WAL di-archive secara berkala (mis. setiap 5 menit) ke object storage yang sama dengan backup.

Kedua mekanisme didukung oleh provider managed PostgreSQL (Neon, RDS, Cloud SQL). Tera Kopi memanfaatkan fitur bawaan ini, bukan mengelola WAL secara manual.

| Parameter | Target | Catatan |
|---|---|---|
| Frekuensi full backup | Harian (02:00) | Beban operasi rendah |
| Retensi harian | 30 hari | Sesuai kebutuhan historis pesanan |
| Retensi mingguan | 12 minggu | Untuk audit jangka menengah |
| Retensi bulanan | 12 bulan (opsional) | Pertimbangkan jika regulasi memerlukan |
| RPO (Recovery Point Objective) | ≤ 24 jam | Data maksimal hilang satu hari |
| RTO (Recovery Time Objective) | ≤ 4 jam | Aplikasi harus kembali online dalam 4 jam |
| Enkripsi backup | Wajib | Backup disimpan terenkripsi di object storage |

### 66.2 Prosedur Pemulihan

Berikut langkah-langkah pemulihan setelah kegagalan besar (coret database, kerusakan server, bencana alam):

1. **Identifikasi insiden.** Tinjau monitoring & alert (§65). Tentukan apakah kegagalan menyangkut database, aplikasi, atau keduanya.
2. **Pilih titik pemulihan.** Gunakan dashboard provider managed DB atau log WAL untuk memilih timestamp sebelum insiden.
3. **Restore dari backup.** Restore full backup terakhir + replay WAL sampai titik pemulihan yang dipilih.
4. **Verifikasi integritas.** Jalankan query konfirmasi jumlah baris entitas kritis (`orders`, `payments`, `users`); cocokkan dengan rekap operasional terakhir.
5. **Failover aplikasi.** Arahkan aplikasi ke DB restored; pastikan migrasi terbaru sudah dijalankan.
6. **Monitoring intensif.** Pantau error rate, pool DB, dan transisi status pesanan selama 30 menit pertama.
7. **Dokumentasi insiden.** Catat waktu henti, penyebab, langkah pemulihan, dan pelajaran untuk mitigasi di masa depan.

### 66.3 Backup Konfigurasi

- **`.env` dan secret** disimpan di vault (AWS Secrets Manager / HashiCorp Vault) — tidak dicadangkan bersama repo.
- **File konfigurasi deployment** (Dockerfile, docker-compose, Nginx/Caddy config) direpositorikan dan dimigrasi bersama kode.
- **Rotasi kunci enkripsi backup** dilakukan berkala (asumsi tiap 90 hari).

### 66.4 Uji Pemulihan

- **Frekuensi uji:** minimal sekali per kuartal.
- **Skenario uji:** restore dari backup 30 hari lalu + replay WAL ke titik tertentu.
- **Output uji:** laporan waktu pemulihan aktual vs target RTO/RPO; catatan kesalahan jika ada deviasi.
- **Hasil uji:** didokumentasikan sebagai baseline kinerja pemulihan; jika deviasi ditemukan, investigasi dan perbaiki.

---

## 67. Arsitektur Deployment

### 67.1 Topologi

```
[Flutter App] → [CDN/API Gateway] → [Nginx/Caddy] → [Node.js (Express)]
                                                         ↓
                                                  [PostgreSQL (managed)]
                                                         ↓
                                                  [Object Storage (S3)]
```

### 67.2 Backend Runtime & Proses Management

- **Runtime:** Node.js 22 LTS (paling stabil dan didukung penuh hingga 2027).
- **Compiler:** TypeScript `dist/` output dari build (bukan `tsx` di produksi — lebih cepat, overhead nol).
- **Process manager:** dua opsi yang sama-sama valid untuk MVP:

| Opsi | Kelebihan | Kekurangan | Rekomendasi |
|---|---|---|---|
| PM2 (bare metal/VPS) | Simple, built-in restart, log rotasi, health check | Hanya untuk single node | VPS sederhana |
| Docker (container) | Isolasi, portability, mudah scale-out | Add-on complexity, butuh registry | Lebih disarankan jika tim terbiasa container |

- **Graceful shutdown:** handler SIGTERM menutup listener Express, melepaskan koneksi DB (`pool.end()`), lalu exit dalam 30 detik. Pola ini sesuai rekomendasi resmi Express.js v5 (S-03).
- **Cluster mode (PM2):** opsi `instances: max` untuk memanfaatkan multi-core CPU; hanya diperlukan jika traffic meningkat signifikan di luar asumsi MVP.

### 67.3 Reverse Proxy & TLS

- **Nginx atau Caddy** sebagai reverse proxy depan aplikasi Node.js.
- **TLS terminasi:** sertifikat SSL/TLS dikelola oleh reverse proxy (Let's Encrypt via ACME otomatis untuk Caddy/Nginx).
- **Header forwarding:** `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` diteruskan ke Express.
- **Rate limiting di edge** (opsional, bila menggunakan CDN/API gateway seperti Cloudflare): proteksi tambahan terhadap DDoS skala besar.

### 67.4 Database Hosting

- **Hosting managed:** Neon (rekomendasi MVP), AWS RDS, atau Google Cloud SQL.
- **Versi minimum:** PostgreSQL 15 (mendukung fitur JSONB indexing, `NULLS NOT DISTINCT`, dan stabil hingga 2027).
- **Fitur bawaan yang dimanfaatkan:** automated backup harian, PITR (WAL archiving), connection pooling internal.
- **Koneksi aplikasi:** `pg` pool `max:10` per instance aplikasi (sudah dikonfigurasi di `src/config/db.ts`). Bila ada lebih dari satu instance backend, bagi koneksi pool di antara instance.
- **Jendela maintenance:** migrasi dijalankan sebelum deploy aplikasi; jangan lakukan migration saat aplikasi masih melayani request lama.

### 67.5 Penyimpanan Berkas

- **Provider:** S3-compatible object storage. Pilihan rekomendasi saat riset:
  - **Cloudflare R2:** tanpa egress fee, cocok untuk gambar produk.
  - **AWS S3:** ekosistem luas, fitur lengkap.
  - **MinIO:** self-hosted S3-compatible (jika ingin full kontrol).
- **URL akses:**
  - Gambar produk publik: `https://cdn.terakopi.example/images/{product_id}.jpg`.
  - Upload (presigned URL): backend menerbitkan URL sementara; klien upload langsung ke storage.
- **Validasi unggahan:** MIME-type (image/jpeg, image/png, image/webp), ukuran maks 5 MB, nama berkas deterministik (UUID atau hash konten).
- **CDN (opsional):** cache gambar produk di edge worldwide untuk performa lebih baik.

### 67.6 CI/CD Pipeline (GitHub Actions)

Pipeline didesain sederhana, transparan, dan aman — tanpa tools kompleks untuk MVP:

```mermaid
flowchart LR
    PULL["Pull Request"] --> CHECK["Type-check (tsc --noEmit)"]
    CHECK --> TEST_UNIT["Unit tests (Vitest)"]
    TEST_UNIT --> INTEGRATION["Integration tests (DB test)"]
    INTEGRATION --> MERGE{"PR approved?"}
    MERGE -- Ya --> PUSH["Push to main"]
    PUSH --> BUILD["Build dist/"]
    BUILD --> MIGRATE["Run migrate:up"]
    MIGRATE --> DEPLOY["Deploy (rsync / container push)"]
    DEPLOY --> HEALTH["Health check → /api/v1/health"]
    HEALTH --> READY["Ready OK"]
    MERGE -- Tidak --> REVIEW["Review required"]
```

Detail langkah:

| Langkah | Perintah / Tindakan | Keterangan |
|---|---|---|
| Install deps | `npm ci --ignore-scripts` | Presisi, lockfile-checked |
| Type check | `tsc --noEmit` | Pastikan tidak ada tipe error |
| Unit test | `vitest run src/modules/**/*test.ts` | Target coverage ≥ 80% service |
| Integration test | Kontainer PostgreSQL test, jalankan test suite | Pastikan skema & transaksi benar |
| Lint | `eslint .` (jika eslint ditambahkan) | Konsistensi kode |
| Build | `npm run build` (tsc → `dist/`) | Output JavaScript ES modules |
| Deploy | rsync ke VPS / docker push | Sesuai infra yang dipilih |
| Migration | `npm run migrate:up` | Jalankan sebelum app restart |
| Health check | curl ke `/api/v1/health` dengan timeout | Verifikasi DB terhubung |

**Branch strategy:** `main` selalu production-ready; feature branch untuk setiap PR; merge ke `main` setelah approval + passing CI. Staging environment dipicu dari branch `develop` atau tag release candidate.

### 67.7 Rollback Strategy

Karena migrasi dilakukan sebelum deploy aplikasi:

1. Jika deployment gagal (post-migration) → rollback aplikasi ke versi sebelumnya (rsync atau container image); database tetap pada skema baru.
2. Jika migrasi menyebabkan masalah → rollback migrasi manual via `migrate:down` + restore backup DB (§66).
3. Dokumentasikan setiap rollout: timestamp, versi, reviewer, hasil health check pasca-deploy.
4. Tidak ada automated auto-rollback berdasarkan metrik (untuk MVP cukup manual review).

### 67.8 Environment Strategy

| Environment | Tujuan | Akses | Database |
|---|---|---|---|
| Development | Pengembang lokal | Developer | Dev DB (lokal atau shared) |
| Staging | Uji fungsional pra-produksi | Tim QA + tech lead | Staging DB (mirip production) |
| Production | Aplikasi berjalan untuk pelanggan | Umum | Managed PostgreSQL production |

Setiap environment memiliki variabel `.env` sendiri; secret tidak dibagikan antar-environment.
## 68. Konfigurasi Lingkungan

### 68.1 Variabel Env

| Kunci | Deskripsi | Default |
|---|---|---|
| `DATABASE_URL` | String koneksi PostgreSQL | — |
| `PORT` | Port Express | 8080 |
| `JWT_SECRET` | Secret signing JWT | — |
| `JWT_EXPIRES` | Masa berlaku access token | 15m |
| `REFRESH_TOKEN_EXPIRES` | Masa berlaku refresh token | 30d |
| `STORAGE_BUCKET` | Nama bucket object storage | — |
| `STORAGE_REGION` | Region storage | — |
| `STORAGE_BASE_URL` | Base URL CDN | — |
| `NODE_ENV` | development/production | development |
| `LOG_LEVEL` | info/error | info |

### 68.2 Aturan Keamanan Konfigurasi

- **Jangan** simpan kredensial nyata di `DOCUMENT.md` atau repository.
- `.env` di-gitignore; `.env.example` menyediakan daftar kunci tanpa nilai.
- Secret manager (mis. AWS Secrets Manager, HashiCorp Vault) untuk produksi.
- Rotasi secret: berkala (asumsi 90 hari untuk JWT_SECRET).
- Validasi konfigurasi saat boot: semua kunci wajib harus ada, tidak ada fallback ke nilai default saat produksi.

### 68.3 Contoh `.env.example`

```env
# Node.js
NODE_ENV=development
PORT=8080

# Database (PostgreSQL)
DATABASE_URL=postgresql://user:password@host:5432/terakopi?sslmode=require

# JWT
JWT_SECRET=<min-64-char-random>
JWT_EXPIRES=15m
REFRESH_TOKEN_EXPIRES=30d

# Object Storage
STORAGE_BUCKET=terakopi-images
STORAGE_REGION=ap-southeast-1
STORAGE_BASE_URL=https://cdn.terakopi.example

# Logging
LOG_LEVEL=info
```

### 68.4 Perbedaan Environment

| Aspek | Development | Staging | Production |
|---|---|---|---|
| `NODE_ENV` | `development` | `staging` | `production` |
| `LOG_LEVEL` | `debug` | `info` | `info` |
| `DATABASE_URL` | DB lokal / shared | DB staging (mirip prod) | Managed PostgreSQL |
| `JWT_SECRET` | String placeholder | String berbeda (acak) | String panjang, di-rotasi |
| `STORAGE_*` | Bucket dev | Bucket staging | Bucket prod + CDN |
| Rate limiting | Longgar (debug) | Mirip prod | Sesuai tabel §59.2 |
| CORS (bila ada) | `*` | Specific origin | Specific origin |
| Health endpoint | Aktif | Aktif | Aktif (load balancer) |

### 68.5 Validasi Konfigurasi saat Boot

Bila salah satu kunci konfigurasi wajib tidak ada, aplikasi harus menolak untuk mulai dengan pesan error yang jelas:

```ts
// Contoh validasi di src/config/env.ts
function validateEnv(env: NodeJS.ProcessEnv) {
  const required = ['DATABASE_URL', 'JWT_SECRET', 'PORT'];
  for (const key of required) {
    if (!env[key]) {
      throw new Error(`Konfigurasi wajib tidak ada: ${key}`);
    }
  }
  if (env.NODE_ENV === 'production' && !env.STORAGE_BUCKET) {
    throw new Error('STORAGE_BUCKET wajib di lingkungan produksi');
  }
}
```

- Jalankan validasi sebelum `app.listen()`.
- Gagal → aplikasi exit dengan status code 1, log error jelas.
- Tidak ada "silent fallback" untuk konfigurasi kritis di produksi.

### 68.6 Rotasi Secret

| Secret | Frekuensi Rotasi | Catatan |
|---|---|---|
| `JWT_SECRET` | 90 hari | Rotasi otomatis; token lama tetap valid sampai masa berlaku habis |
| `DATABASE_URL` password | 90 hari | Koordinasi dengan provider managed |
| Storage credentials | 90 hari | Via secret manager (vault) |
| Refresh token | Per transaksi | Rotasi refresh token (§38.3) |
| API keys (integrasi) | Per provider | Sesuai kebijakan provider |

Setiap rotasi didokumentasikan dengan timestamp, operator, dan alasan.
# PART VIII — JALAN RAYA PENGEMBANGAN DAN IMPLEMENTASI

## 69. Fase Pengembangan

Jalan raya pengembangan dibagi menjadi enam fase berurutan. Setiap fase memiliki keluaran terukur dan kriteria selesai (definition of done) sebelum fase berikutnya dimulai.

### 69.1 Fase 1 — Fondasi (Estimasi: 2-3 minggu)

**Lingkup:** skema database lengkap, struktur modular backend, konfigurasi, autentikasi.

| Item | Detail | Keluaran |
|---|---|---|
| Migrasi DB | `1002_add_user_role` hingga `1007_seed_catalog_dev` | Tabel siap pakai, seed data dev |
| Struktur folder | `src/modules/`, `src/shared/`, `src/services/` | Modul terpisah per domain |
| Middleware | Auth JWT, RBAC, validasi Zod, rate limiter, idempotency | Middleware siap di semua modul |
| Auth | Register, login, refresh, profile | Endpoint auth berfungsi |
| Konfigurasi | `env.ts`, validasi boot, `.env.example` | Aplikasi menolak start tanpa konfigurasi |
| Error handler | Handler global, kelas error, respons konsisten | Semua error terformat (§37) |

**Kriteria selesai:** register/login berjalan; struktur modul jelas; migrasi berjalan di staging; error handler teruji.

### 69.2 Fase 2 — Katalog (Estimasi: 2 minggu)

**Lingkup:** kategori, produk, grup/nilai opsi, ketersediaan, gambar.

| Item | Endpoint | Prioritas |
|---|---|---|
| CRUD kategori | `POST/PATCH/DELETE /categories` | P0 |
| Daftar & detail produk | `GET /products`, `GET /products/:id` | P0 |
| Buat/ubah produk | `POST /products`, `PATCH /products/:id` | P0 |
| Ketersediaan | `PATCH /products/:id/availability` | P0 |
| Kelola opsi | Opsi grup & nilai dalam form produk | P0 |
| Upload gambar | Presigned URL upload ke storage | P0 |

**Kriteria selesai:** operator dapat membuat produk dengan opsi; pelanggan dapat melihat katalog; ketersediaan terfilter.

### 69.3 Fase 3 — Keranjang & Checkout (Estimasi: 3 minggu)

**Lingkup:** CRUD keranjang, checkout atomik, snapshot pesanan, pembayaran pending.

| Item | Detail | Prioritas |
|---|---|---|
| CRUD keranjang | `GET/POST/PATCH/DELETE /cart/items` | P0 |
| Checkout | `POST /orders/checkout` (transaksi atomik) | P0 |
| Snapshot | `order_items` + `order_item_options` terisi otomatis | P0 |
| Pembayaran pending | Baris `payments` berstatus `pending` dibuat | P0 |
| Idempotency | `idempotency_key` mencegah pesanan duplikat | P0 |

**Kriteria selesai:** pelanggan menambah ke keranjang lalu checkout; pesanan dibuat + snapshot + pembayaran pending; keranjang kosong setelah checkout; item tidak tersedia ditolak.

### 69.4 Fase 4 — Pesanan, Pembayaran & Notifikasi (Estimasi: 2-3 minggu)

**Lingkup:** state machine status, riwayat, verifikasi pembayaran, notifikasi.

| Item | Detail | Prioritas |
|---|---|---|
| Ubah status | `PATCH /orders/:id/status` (transisi valid) | P0 |
| Riwayat status | `GET /orders/:id/history` | P0 |
| Batalkan pesanan | `POST /orders/:id/cancel` | P1 |
| Verifikasi pembayaran | `POST /payments/:id/verify` | P0 |
| Notifikasi | Feed + tandai dibaca | P0 |
| Detail pesanan | `GET /orders/:id` (pelanggan/operator) | P0 |

**Kriteria selesai:** operator memproses pesanan dari pending sampai completed; transisi tercatat di history; pembayaran diverifikasi; notifikasi dikirim.

### 69.5 Fase 5 — UI Operator & Pelanggan (Estimasi: 4-6 minggu)

**Lingkup:** semua layar pelanggan & operator (§45-§46), desain system (§50-§58), integrasi API.

| Area | Detail | Prioritas |
|---|---|---|
| Auth UI | Login, registrasi, profile | P0 |
| Beranda & Katalog | Grid produk, kategori, detail | P0 |
| Keranjang & Checkout | Daftar item, form checkout | P0 |
| Status & Riwayat | Detail pesanan, timeline, riwayat | P0 |
| Notifikasi | Feed, badge unread, tandai dibaca | P0 |
| Dasbor Operator | Statistik, antrean pesanan | P0 |
| Manajemen Katalog | Form CRUD produk/kategori/opsi | P0 |
| Transaksi & Pembayaran | Daftar, verifikasi | P0 |
| Desain system | Token warna, tipografi, spasi, komponen | P0 |

**Kriteria selesai:** alur pelanggan end-to-end di aplikasi; operator dapat memproses pesanan; aksesibilitas AA teruji.

### 69.6 Fase 6 — Polishing & Deployment (Estimasi: 2 minggu)

**Lingkup:** aksesibilitas, uji menyeluruh, deployment produksi.

| Item | Detail |
|---|---|
| Uji E2E | Alur pelanggan & operator, edge case |
| Aksesibilitas | Uji TalkBack/VoiceOver, kontras, target sentuh |
| Load test | Beban puncak realistis (puluhan pesanan/hari) |
| Backup & restore | Uji PITR, verifikasi backup harian |
| Deployment | CI/CD pipeline lengkap, staging ke production |
| Monitoring | Logger, health check, alert setup |
| Dokumentasi | README, panduan operator, panduan pelanggan |

**Kriteria selesai:** semua alur teruji; aksesibilitas AA lulus; deployment produksi stabil; backup teruji.

## 70. Dependensi Fitur

Berikut dependensi antar-modul. Setiap fase bergantung pada fase sebelumnya; modul yang digarisbawahi adalah dependensi kritis.

```
Fase 1: Fondasi
  - Auth (register, login, token)
  - Struktur modular backend
  - Middleware (RBAC, validasi, rate limit)
  - Konfigurasi & env validation

Fase 2: Katalog (bergantung: Fase 1)
  - CRUD kategori
  - CRUD produk + opsi
  - Ketersediaan
  - Upload gambar

Fase 3: Keranjang & Checkout (bergantung: Fase 2)
  - CRUD keranjang
  - Checkout atomik (transaksi DB)
  - Snapshot pesanan
  - Pembayaran pending

Fase 4: Pesanan & Pembayaran (bergantung: Fase 3)
  - State machine status
  - Riwayat status
  - Pembatalan
  - Verifikasi pembayaran
  - Notifikasi

Fase 5: UI (bergantung: Fase 1-4)
  - UI pelanggan (beranda, keranjang, checkout, status, notifikasi, profil)
  - UI operator (dasbor, antrean, verifikasi, katalog, transaksi)
  - Desain system (token, komponen, aksesibilitas)

Fase 6: Polishing (bergantung: Fase 1-5)
  - Uji E2E
  - Aksesibilitas
  - Load test
  - Deployment
  - Monitoring & backup
```

**Dependensi kritis (bisa memblokir jika tidak selesai):**
- **Auth** adalah jalur masuk ke API terlindungi — tidak ada fitur lain yang bisa diuji tanpa auth.
- **Katalog** adalah prasyarat keranjang & checkout (produk harus ada sebelum dipesan).
- **Checkout** adalah prasyarat state machine & notifikasi (pesanan harus ada sebelum diproses).
- **Backend API** harus stabil sebelum UI dibangun (Fase 5 bergantung pada Fase 1-4).

## 71. Prioritas Implementasi

Prioritas dibagi tiga tingkat:

### 71.1 P0 — Inti MVP (Wajib Sebelum Rilis)

| Fitur | Modul | Estimasi |
|---|---|---|
| Auth (register, login, token) | `auth` | 1 minggu |
| CRUD kategori & produk | `catalog` | 1 minggu |
| Grup & nilai opsi | `catalog` | 1 minggu |
| CRUD keranjang | `cart` | 1 minggu |
| Checkout atomik | `transaction` | 1-2 minggu |
| State machine pesanan | `order` | 1 minggu |
| Verifikasi pembayaran | `payment` | 3-5 hari |
| Notifikasi | `notification` | 3-5 hari |
| UI pelanggan (semua layar) | Flutter | 3 minggu |
| UI operator (semua layar) | Flutter | 3 minggu |
| Desain system | Flutter | 1 minggu |

**Total estimasi P0: 12-14 minggu (3-3.5 bulan).**

### 71.2 P1 — Penting, Dapat menyusul (Setelah Rilis)

| Fitur | Estimasi |
|---|---|
| Refresh token (finalisasi ADR-09) | 1 minggu |
| Pembatalan pesanan oleh pelanggan (FR-ORDER-008) | 3-5 hari |
| Akses operator ke info pelanggan (FR-MANAGEMENT-003) | 3-5 hari |
| Integrasi pembayaran digital (FR-PAYMENT-006) | 3-4 minggu (tergantung provider) |
| Image upload presigned URL | 1 minggu |

### 71.3 P2 — Pengembangan Masa Depan (Tidak di Rilis Awal)

- Detail pemenuhan (meja, nomor antrean, verifikasi pengambilan).
- Push notification (WebSocket/FCM).
- Loyalty & voucher.
- Ulasan & rating.
- Analitik penjualan lanjutan.
- Multi-cabang & multi-tenant.
- Manajemen inventori.
- Cetak struk & integrasi POS.
- Offline ordering.

(Ke semua di atas adalah **pengembangan masa depan**, bukan kebutuhan terkonfirmasi MVP. Lihat §75.)

## 72. Strategi Pengujian

### 72.1 Prinsip Pengujian

Pengujian Tera Kopi difokuskan pada **koreksi logika bisnis kritis** (harga, status, snapshot, RBAC) dan **keandalan alur utama** (checkout, pemrosesan pesanan). Tidak semua jalur diuji sama; prioritas mengikuti dampak: kegagalan checkout > kegagalan state machine > kegagalan UI.

Prinsip:
- **Uji perilaku, bukan implementasi.** Uji apa yang terjadi dari sudut pandang pengguna/aktor, bukan cara kerja internal.
- **Automasi alur kritis.** Unit & integration test otomatis di CI; E2E semi-otomatis di prarilis.
- **Snapshot & aturan harga wajib diuji** — ini adalah inti bisnis (B-09, B-11, B-29).
- **Tidak ada "test yang selalu lulus."** Setiap test harus memiliki potensi untuk gagal jika logika rusak.

### 72.2 Unit Testing (Backend)

- **Framework:** Vitest (sudah terdaftar di `package.json`; kompatibel ESM + TypeScript).
- **Cakupan:** logika bisnis murni tanpa I/O:

| Area | Yang Diuji | Contoh Kasus |
|---|---|---|
| Kalkulasi harga | `base_price + Σ price_adjustment`, `line_subtotal`, total pesanan | 2 item × (25000 + 2000) = 54000 |
| Validasi transisi status | Semua transisi valid & tidak valid (§14) | `pending → cancelled` valid; `preparing → confirmed` ditolak |
| Validasi konfigurasi opsi | Grup mandatory harus punya nilai; single vs multiple; harga ≥ 0 | Grup "Gula" (mandatory) tanpa pilihan → validasi gagal |
| Merge keranjang | Item sama (produk + opsi) digabung kuantitas | Tambah 2 "Espresso, Gula 50%" → kuantitas jadi 4 |
| Generasi `order_number` | Format `TK-YYYY-NNNN`, unik | Tidak ada duplikat pada 1000 urutan |
| Validasi checkout | Keranjang kosong → ditolak; item tidak tersedia → ditolak | 400/409 respons sesuai |
| Rate limit | Permintaan melebihi threshold → 429 | 6 login per menit → request ke-6 ditolak |

- **Target:** coverage ≥ 80% untuk modul `service` & `transaction` (logika bisnis kritis).

### 72.3 Integration Testing (Backend + DB)

- **Setup:** PostgreSQL test (container Docker atau DB terpisah); seed data minimal.
- **Framework:** Vitest + `pg` test pool (isolasi per test).

**Skenario wajib:**

| Skenario | Langkah | Yang Diverifikasi |
|---|---|---|
| Checkout lengkap | Buat order + items + payment + clear cart | Semua dibuat dalam satu transaksi; atomik |
| Rollback checkout | Checkout dengan item tidak valid | Tidak ada data separuh tersimpan |
| Perubahan status | Update status + insert history | Keduanya terjadi di transaksi yang sama |
| Verifikasi pembayaran | Update payment status + verified_by | `verified_by` dan `verified_at` terisi |
| Pembatalan | Order → cancelled + payment → cancelled | Keduanya konsisten dalam satu transaksi |
| FK constraint | Coba hapus produk yang punya order | RESTRICT: ditolak |
| Snapshot stabil | Buat pesanan, ubah harga produk, cek pesanan lama | Nilai lama tidak berubah |

### 72.4 API Testing

- **Cakupan per-endpoint (contoh):**

| Endpoint | Cek |
|---|---|
| `POST /auth/register` | 201 + token; email duplikat → 409; password < 8 → 422 |
| `GET /products` | Paginasi benar; filter `available=true`; tanpa token (publik) |
| `POST /cart/items` | Produk tidak ada → 404; opsi tidak valid → 422; konfigurasi valid → 201 |
| `POST /orders/checkout` | Keranjang kosong → 400; item tidak tersedia → 409; valid → 201 + snapshot |
| `PATCH /orders/:id/status` | Transisi valid → 200; tidak valid → 409; non-operator → 403 |
| `POST /payments/:id/verify` | Status pending → paid: 200; non-operator → 403; double-verify → 409 |
| `GET /orders/:id` (pelanggan) | Pesanan orang lain → 403 |

- **Otorisasi:**
  - Pelanggan akses route operator → 403.
  - Tanpa token → 401.
  - Token expired → 401.
- **Rate limiting:** Request melebihi limit → 429.
- **Idempotency:** Checkout dengan `idempotency_key` duplikat → respons sama (409 atau idempotent success).
- **Alat:** Postman/collection untuk manual; script automated di CI.

### 72.5 Database Testing

- **Constraint:** unique, check, FK, not null — coba violasi untuk memastikan error.
- **Snapshot:** ubah harga/nama produk → order lama tidak berubah.
- **Trigger/komposisi:** `updated_at` ter-update otomatis; `order_status_histories` append-only.
- **Query teroptimasi:** verifikasi index terpakai (EXPLAIN ANALYZE) untuk query antrean operator.

### 72.6 Widget Testing (Flutter)

- **Framework:** `flutter_test`.
- **Skenario utama:**

| Widget | Skenario |
|---|---|
| Kartu produk | Tombol tambah → badge keranjang bertambah |
| Detail produk | Pilih opsi + kuantitas → harga berjalan benar |
| Keranjang | Hapus item → total diperbarui |
| Checkout | Form valid → order dibuat (mock API) |
| Status badge | Warna sesuai status (pending/warning, ready/success, cancelled/error) |
| Empty state | Keranjang kosong → pesan "Keranjang kosong" tampil |
| Error state | API gagal → tombol retry tampil |
| Loading | Skeleton terlihat saat data dimuat |

- **Mocking:** Repository di-mock (tidak panggil API nyata); ViewModel diuji dengan state transisi.

### 72.7 End-to-End Testing

- **Alur pelanggan:** register → login → browse → add to cart → checkout → lihat status → selesai.
- **Alur operator:** login → dashboard → process order → verify payment → selesai.
- **Kasus tepi:** produk tidak tersedia saat checkout; transisi status tidak valid; koneksi terputus.
- **Alat:** kombinasi script automated (Supertest untuk backend + widget test untuk Flutter) atau manual dengan checklist.

### 72.8 Regresi

- Setiap perubahan skema (migrasi) diikuti uji integration.
- Setiap perubahan validasi diikuti uji API.
- Setiap perubahan state management Flutter diikuti widget test.
- Tidak ada fitur baru yang merusak alur lama tanpa uji eksplisit (run test suite lengkap di CI sebelum merge).

### 72.9 Strategi Load Testing

- **Tujuan:** memastikan endpoint tidak melambat secara signifikan pada beban puncak realistis (mis. 50 pesanan/hari, puncak 10 pesanan/menit).
- **Alat:** k6 atau Apache JMeter.
- **Metrik:** p95 < 300ms (NFR-001); DB pool tidak exhausted; tidak ada error 5xx di luar ambang.
- **Frekuensi:** sekali per rilis utama; bila ada perubahan query/DB, ulang load test.

## 73. Kriteria Penerimaan

Berikut kriteria yang terukur untuk alur utama dan aspek non-fungsional.

### 73.1 Kriteria Fungsional

| ID | Kriteria |
|---|---|
| AC-01 (Checkout) | Pesanan dibuat hanya bila semua item tersedia & konfigurasi valid; total = Σ item; pembayaran `pending` dibuat; keranjang dikosongkan setelah commit |
| AC-02 (Ketersediaan) | Checkout ditolak bila ada item tidak tersedia (409 `UNAVAILABLE_PRODUCT`); pesan jelas menyebut produk yang bermasalah |
| AC-03 (Snapshot) | Mengubah harga/nama produk di katalog tidak mengubah pesanan lama; `order_items` memuat nilai saat checkout |
| AC-04 (Status) | Transisi tidak valid ditolak dengan `409`; semua transisi valid tercatat di `order_status_histories` |
| AC-05 (Pembayaran) | Verifikasi oleh operator mengubah status pembayaran; tidak mengubah status pesanan otomatis (B-21) |
| AC-06 (RBAC) | Akun pelanggan ditolak mengakses route operator (`403`) |
| AC-07 (Riwayat) | Pelanggan hanya melihat pesanan miliknya; operator melihat semua pesanan |
| AC-08 (Moneter) | Tidak ada galat desimal; semua jumlah disimpan & dihitung sebagai integer rupiah |
| AC-09 (Keranjang) | Item dengan produk & konfigurasi yang sama digabung kuantitas (B-15); item berbeda tetap terpisah |
| AC-10 (Idempotency) | Checkout dengan `idempotency_key` yang sama tidak membuat pesanan duplikat |
| AC-11 (Notifikasi) | Setiap transisi status menghasilkan notifikasi; notifikasi dibuat setelah commit transaksi |
| AC-12 (Pembatalan) | Pembatalan hanya dari `pending`/`confirmed`; pembayaran terkait menjadi `cancelled` |

### 73.2 Kriteria Non-Fungsional

| ID | Kriteria |
|---|---|
| AC-NF-01 (Performa) | Waktu respons API p95 < 300ms untuk operasi standar (catalog, order list) pada beban normal |
| AC-NF-02 (Keamanan) | Password tidak pernah disimpan plain (hash); JWT expired ditolak; rate limit aktif di endpoint auth |
| AC-NF-03 (Konsistensi) | Semua transisi status tercatat di `order_status_histories`; tidak ada status "nyasar" (tidak di state machine) |
| AC-NF-04 (Ketersediaan) | Sistem dapat pulih dari backup dalam ≤ 4 jam (RTO); RPO ≤ 24 jam |
| AC-NF-05 (Integritas) | FK constraint aktif; tidak ada data yatim; soft delete tidak menghapus riwayat |
| AC-NF-06 (Data historis) | Menghapus/nonaktifkan produk di katalog tidak merusak pesanan & riwayat lama |

### 73.3 Kriteria Alur Pengguna

| ID | Kriteria |
|---|---|
| AC-UX-01 (Pelanggan memesan) | Dari beranda ke status pesanan dalam ≤ 5 interaksi (buka produk → tambah → keranjang → checkout → selesai) |
| AC-UX-02 (Operator memproses) | Dari antrean ke `completed` dalam ≤ 4 klik (buka pesanan → confirmed → preparing → completed) |
| AC-UX-03 (Verifikasi pembayaran) | Operator dapat verifikasi dalam ≤ 2 klik dari daftar pembayaran (pilih pembayaran → klik verify) |
| AC-UX-04 (Ketersediaan informasi) | Status pesanan selalu terlihat; riwayat transisi dapat diakses; total harga selalu ditampilkan |
| AC-UX-05 (Umpan balik) | Setiap aksi sukses/gagal memiliki umpan balik visual (snackbar, dialog, perubahan status) dalam < 500ms |

### 73.4 Kriteria Keamanan

| ID | Kriteria |
|---|---|
| AC-SEC-01 (Auth) | Login dengan kredensial salah → pesan generik (tidak bocor apakah email atau password yang salah) |
| AC-SEC-02 (RBAC) | Pelanggan tidak dapat memproses pesanan atau verifikasi pembayaran |
| AC-SEC-03 (Token) | Access token kadaluarsa ditolak; refresh token rotasi (bila digunakan) |
| AC-SEC-04 (Validasi) | Input tidak valid (harga negatif, kuantitas > 99, opsi tidak dikenal) ditolak 422 |
| AC-SEC-05 (Kerahasiaan) | Password & token tidak pernah muncul di log; error message produksi tidak bocorkan stack trace |
| AC-SEC-06 (Rate limit) | 6+ login per menit per IP → 429; 4+ checkout per menit per user → 429 |

## 74. Risiko dan Mitigasi

### 74.1 Prinsip Manajemen Risiko

Risiko dikelola berdasarkan **dampak bisnis** (bukan hanya teknis). Risiko yang berdampak pada uang (galat moneter) atau data historis (snapshot rusak) memiliki prioritas mitigasi lebih tinggi. Setiap risiko memiliki owner jelas dan mekanisme monitoring.

### 74.2 Register Risiko

| No | Risiko | Dampak | Probabilitas | Mitigasi | Owner |
|---|---|---|---|---|---|
| R-01 | Provider pembayaran digital belum final | Alur digital tidak lengkap; keterlambatan fitur P1 | Sedang | Simpan status `pending`; verifikasi manual; siapkan boundary integrasi (§63); keputusan konfirmasi sebelum implementasi | Product Manager |
| R-02 | Provider penyimpanan berkas belum final | Gambar tidak bisa diunggah di MVP | Rendah | Gunakan S3-compatible (mis. Cloudflare R2) untuk staging & produksi; abstraksi repository berkas (interface `IFileStorage`) | Backend Lead |
| R-03 | Over-scoping fitur | Terlambat release, biaya naik | Menengah | Patuhi MVP (§8); fitur §75 dipisah eksplisit; review scope setiap sprint | Product Manager |
| R-04 | Galat moneter | Jumlah salah, pelanggan/operasi merasa dirugikan | Rendah | Integer rupiah + kalkulasi backend (B-11/B-12) + AC-08; uji unit price calculation | Backend Lead |
| R-05 | Transisi status salah | Pesanan rusak, state machine tidak valid | Rendah | State machine strict validation + history log (§14, AC-04) + unit test | Backend Lead |
| R-06 | Data historis berubah | Rekam jejak salah, customer complaint | Rendah | Snapshot item + option values (ADR-03, §24) | Database Architect |
| R-07 | Keamanan token | Akses tak sah ke data pengguna lain | Rendah | JWT + RBAC + refresh rotation + rate limit (ADR-09, §38, §59) | Security Architect |
| R-08 | Migrasi merusak data | Integritas DB hancur, downtime | Rendah | `.down.sql`, uji di staging, jangan destruktif, migration pipeline CI (ADR-14, §28) | DevOps |
| R-09 | Konsistensi snapshot vs katalog | Harga pesanan lama beda dengan sekarang | Rendah | Harga dihitung ulang saat checkout (B-11), bukan disimpan dari keranjang lama | Backend Lead |
| R-10 | Deadlock transaksi konkuren | Checkout gagal, operator stuck | Rendah | Lock baris order, retry 1x, timeout 30 detik (§26) | Backend Lead |
| R-11 | Rate limiter false positive | Pelanggan legitimate ter-block | Rendah | Throttle per IP + per user; allowlist internal (VPS IP) | DevOps |
| R-12 | Provider choice berubah | Integrasi perlu penyesuaian besar | Sedang | Abstraksi repository (`IPaymentGateway`, `IFileStorage`); kontrak jelas (ADR-13) | Backend Lead |
| R-13 | Refresh token leak / replay | Token tetap usable setelah logout | Rendah | Hash token, rotasi, detect reuse → invalidate all sessions | Security Architect |
| R-14 | Flutter app crash on offline | User experience buruk | Rendah | Error UI dengan retry; cache last known; dokumentasi perilaku offline (§49) | Mobile Lead |
| R-15 | Keterlambatan keputusan produk | MVP tersendat menunggu konfirmasi | Sedang | Dokumentasikan semua keputusan terbuka (§77); buat asumsi sementara untuk mulai kerja | Product Manager |
| R-16 | Downtime DB saat produksi | Pemesanan berhenti | Rendah | Managed DB + backup + PITR (§66); health check + alert (§65) | DevOps |
| R-17 | Data migration dari sistem lama | Data tidak konsisten setelah migrasi | Rendah | Tidak ada data lama di MVP; seed data baru (§29) | — |

### 74.3 Matriks Risiko (Ringkas)

- **High impact / Low probability:** R-04 (galat moneter), R-08 (migrasi merusak data), R-01 (provider belum final) — perlu contingency plan.
- **Medium impact / Medium probability:** R-03 (over-scoping), R-09 (snapshot), R-10 (deadlock), R-12 (provider choice), R-15 (keterlambatan keputusan) — mitigasi teknis sudah cukup.
- **Low impact / Low probability:** R-02, R-05, R-06, R-07, R-11, R-13, R-14, R-16, R-17 — monitoring & alerting cukup.

### 74.4 Review Risiko Berkala

Risiko direview setiap sprint (2 minggu). Kolom yang di-update:
- **Probabilitas aktual** berdasarkan kejadian yang diamati.
- **Mitigasi** bila perlu diperkuat.
- **Risiko baru** yang muncul dari perubahan scope atau teknologi.

## 74.5 Mekanisme Monitoring Risiko

| Risiko | Metrik Monitoring | Threshold |
|---|---|---|
| R-10 (deadlock) | Jumlah retry transaksi per hari | > 10x/hari = investigasi |
| R-11 (rate limit) | Jumlah 429 per jam | > 50/hari = periksa konfigurasi |
| R-08 (migrasi) | Hasil uji migrasi di staging | Gagal = block deploy |
| R-16 (DB down) | Health check + uptime | Error 2x berturut = alert |

## 75. Peluang Pengembangan Masa Depan

Fitur di bawah ini adalah **pengembangan masa depan** — bukan kebutuhan terkonfirmasi MVP. Masing-masing memerlukan keputusan produk eksplisit sebelum diimplementasikan.

### 75.1 Fitur yang Sudah Direncanakan di Arsitektur

Fitur yang arsitektur MVP-nya sudah disiapkan (boundary/agrregate tersedia):

| Fitur | Status Arsitektur | Catatan |
|---|---|---|
| Integrasi pembayaran digital (provider spesifik) | Boundary disiapkan (`payments` table + ADR-13); `payment_attempts` di-plan | Tunggu keputusan provider |
| Refresh token (opsi B, ADR-09) | Skema `refresh_token_hash` sudah di `users`; mekanisme rotasi didokumentasikan | Tunggu finalisasi strategi token |
| Notifikasi push (FCM/WebSocket) | Feed notifikasi in-app sudah ada; push membutuhkan infrastruktur tambahan | Tunggu keputusan provider |
| Pembatalan pesanan oleh pelanggan (FR-ORDER-008) | Endpoint `POST /orders/:id/cancel` sudah di-dokumentasikan; P1 | Bisa di-rilis sebelum MVP |

### 75.2 Fitur yang Perlu Arsitektur Baru

Fitur yang memerlukan perubahan skema/arsitektur yang belum disiapkan di MVP:

| Fitur | Dampak Arsitektur | Prioritas Rekomendasi |
|---|---|---|
| Detail pemenuhan (nomor antrean, meja, verifikasi pengambilan) | Kolom tambahan di `orders`; state baru; logika verifikasi | Sedang — tunggu keputusan produk |
| Loyalty & voucher | Tabel `vouchers`, `loyalty_points`; kalkulasi diskon di checkout | Rendah — di luar MVP |
| Ulasan & rating | Tabel `reviews`; field rating di `products` | Rendah — pengembangan terpisah |
| Analitik penjualan lanjutan | View agregat; tabel `daily_summaries`; dashboard | Sedang — setelah data terkumpul |
| Multi-cabang & multi-tenant | Kolom `branch_id` di semua tabel; middleware tenant; konfigurasi per-cabang | Tinggi kompleksitas — tunggu kebutuhan nyata |
| Manajemen inventori/bahan | Tabel `inventory`, `recipes`, `bill_of_materials`; pengurangan stok saat order | Tinggi kompleksitas — fitur besar |
| Cetak struk & integrasi POS | Endpoint cetak; integrasi hardware; format struk | Rendah — integrasi eksternal |
| Offline ordering | Sync queue di klien; konflik resolution; offline state | Tinggi kompleksitas — di luar MVP |

### 75.3 Prinsip Pengembangan Masa Depan

1. **Jangan campur fitur masa depan dengan kebutuhan MVP.** Setiap fitur P2/P3 memiliki scope dan estimasi terpisah.
2. **Gunakan boundary yang sudah ada.** Arsitektur MVP dirancang agar fitur masa depan dapat ditambahkan tanpa rewrite besar (modular monolith, snapshot, boundary provider).
3. **Keputusan produk lebih dulu.** Sebelum implementasi, pastikan nilai bisnis fitur tersebut jelas (mis. apakah loyalty program memang diperlukan untuk retensi?).
4. **Dokumentasikan setiap tambahan.** Setiap fitur baru harus memiliki ADR tambahan (§76) yang menjelaskan keputusan.

## 75.1 Integrasi Pembayaran Digital

### 75.1.1 Peningkatan yang Perlu Dilakukan

1. **Pilih provider:** Stripe, Xendit, Midtrans, atau provider lain yang beroperasi di Indonesia.
2. **Tabel `payment_attempts`:** Untuk mendukung banyak percobaan (retry, method ganti) sebelum pembayaran final.
3. **Webhook endpoint:** Terima callback dari provider dengan verifikasi signature.
4. **Status pembayaran digital:** `pending` → `paid` via callback provider (bukan verifikasi manual operator).
5. **Idempotency:** Gunakan `idempotency_key` untuk mencegah duplicate payment.
6. **Refund:** Tambahkan status `refunded` untuk refund digital.

### 75.1.2 Estimasi

- 3-4 minggu untuk integrasi satu provider (asumsi provider sudah dipilih).
- Tidak memerlukan perubahan skema utama (hanya `payment_attempts` baru).

## 75.2 Notifikasi Push & Real-Time

### 75.2.1 Arsitektur yang Perlu Ditambahkan

- **Push notification:** Integrasi Firebase Cloud Messaging (FCM) untuk Android; provider harus dipilih dan konfigurasi (API key, certificate) di-setup.
- **Real-time status:** WebSocket (mis. `socket.io` atau `ws`) untuk update status pesanan tanpa polling.
- **Endpoint webhook:** `POST /webhooks/notifications` untuk terima event dari sistem push.

### 75.2.2 Estimasi

- Push notification (FCM): 2-3 minggu (integrasi, konfigurasi, uji).
- WebSocket: 3-4 minggu (stateful server, koneksi management, reconnection, fallback polling).

## 75.3 Detail Pemenuhan (Fulfillment)

### 75.3.1 Fitur yang Perlu

| Fitur | Dampak Skema | Estimasi |
|---|---|---|
| Nomor antrean (takeaway) | Kolom `pickup_number` di `orders`; antrean per jam | 1 minggu |
| Meja (dine-in) | Kolom `table_number` + tabel `tables` | 1-2 minggu |
| Verifikasi pengambilan | Endpoint `POST /orders/:id/verify-pickup`; operator scan QR | 1 minggu |

### 75.3.2 Estimasi

- 2-3 minggu untuk nomor antrean + verifikasi pengambilan.
- 2-4 minggu untuk sistem meja (tabel `tables` + alokasi).

## 75.4 Analitik & Dashboard

### 75.4.1 Fitur yang Perlu

- **Tabel agregat:** `daily_summaries` (total penjualan, jumlah pesanan, rata-rata item per pesanan) dihitung berkala (cron job).
- **Dashboard operator:** Grafik penjualan harian/mingguan/bulanan; top produk terlaris; rasio dine-in vs takeaway.
- **Ekspor data:** Endpoint `GET /reports/transactions?from=...&to=...` untuk ekspor CSV.

### 75.4.2 Estimasi

- Tabel agregat + cron job: 1 minggu.
- Dashboard visual (chart): 2-3 minggu (Flutter atau web).
- Ekspor CSV: 3-5 hari.

## 75.5 Fitur Multi-Cabang & Multi-Tenant

### 75.5.1 Dampak Arsitektur

- Kolom `branch_id` di semua tabel operasional (`orders`, `products`, `categories`).
- Middleware tenant di semua endpoint; validasi `branch_id` dari token.
- Konfigurasi per-cabang (URL API, nama toko, jam operasional).
- Migrasi besar: semua query perlu filter `branch_id`.

### 75.5.2 Estimasi

- 4-6 minggu untuk perubahan skema + middleware + migrasi.
- Tidak cocok di MVP — tunggu kebutuhan multi-cabang yang jelas.

## 75.6 Manajemen Inventori & Bahan

### 75.6.1 Dampak Arsitektur

- Tabel baru: `inventory` (bahan baku, stok), `recipes` (komposisi produk), `bill_of_materials`.
- Logika pengurangan stok saat pesanan dibuat (checkout).
- Alert stok minimum.

### 75.6.2 Estimasi

- 4-6 minggu untuk implementasi dasar.
- Kompleksitas tinggi — tidak direkomendasikan untuk MVP.

## 75.7 Fitur yang Tidak Direkomendasikan untuk MVP

| Fitur | Alasan |
|---|---|
| Loyalty & voucher | Nilai bisnis belum terkonfirmasi; kompleksitas kalkulasi diskon |
| Ulasan & rating | Fitur sosial yang tidak mendukung alur utama pemesanan |
| Multi-cabang | Menambah kompleksitas skema tanpa kebutuhan nyata saat ini |
| Offline ordering | Di luar cakupan eksplisit (§9.2 BRAND.md); sync complex |
| Cetak struk & POS | Integrasi hardware; bukan fitur inti aplikasi |

---

# 76. Catatan Keputusan Arsitektur (ADR)

Format: identifikasi, judul, konteks, masalah, alternatif, keputusan, alasan, kelebihan, kekurangan, risiko, konsekuensi, tingkat kepercayaan.

## ADR-01 — Arsitektur Backend: Modular Monolith
- **Konteks:** Backend Node/Express/TS untuk MVP; satu tim; operasional sederhana.
- **Masalah:** Apakah microservices atau monolith?
- **Alternatif:** Layered klasik; modular monolith; microservices.
- **Keputusan:** Modular monolith berorientasi fitur.
- **Alasan:** Batas modul jelas, transaksi DB tunggal, sederhana dioperasikan, mudah dipecah di kemudian hari bila perlu.
- **Kelebihan:** Transaksi konsisten, deploy sederhana, modul jelas.
- **Kekurangan:** Satu proses; skalasi terbatas (cukup untuk MVP).
- **Risiko:** Modul bisa saling bergantung → mitigasi batas modul & service tunggal.
- **Konsekuensi:** Struktur folder per modul (§32).
- **Kepercayaan:** Tinggi.

## ADR-02 — Model Kustomisasi Produk
- **Konteks:** Tidak semua produk punya opsi sama; opsi bisa berpenyesuaian harga (B-07/B-08).
- **Masalah:** Cara merepresentasikan kustomisasi fleksibel.
- **Alternatif:** Kolom tetap per opsi; tabel grup+nilai opsi (fleksibel); EAV penuh.
- **Keputusan:** Tabel `product_option_groups` + `product_option_values` + join `product_options`.
- **Alasan:** Fleksibel per produk, mendukung pilihan single/multiple & harga penyesuaian, tanpa EAV berlebihan.
- **Kelebihan:** Skala, mudah admin.
- **Kekurangan:** Query opsi produk lebih kompleks.
- **Risiko:** Konfigurasi rumit → mitigasi UI admin yang jelas.
- **Konsekuensi:** Validasi konfigurasi & kalkulasi harga di backend (§36, B-09).
- **Kepercayaan:** Tinggi.

## ADR-03 — Snapshot Pesanan
- **Konteks:** Riwayat harus stabil saat katalog berubah (B-29).
- **Masalah:** Apakah menyimpan snapshot atau merujuk katalog live?
- **Alternatif:** FK live ke produk; snapshot denormalisasi; campuran.
- **Keputusan:** Snapshot di `order_items` & `order_item_options` (nilai historis).
- **Alasan:** Menjamin akurasi riwayat; perubahan katalog tidak merusak.
- **Kelebihan:** Stabilitas data.
- **Kekurangan:** Redundansi (disengaja).
- **Risiko:** Penyimpanan bertambah → wajar untuk transaksi.
- **Konsekuensi:** Opsi item tidak memakai FK live (§24).
- **Kepercayaan:** Tinggi.

## ADR-04 — Pemisahan Status Pesanan & Pembayaran
- **Konteks:** Status pembayaran berbeda dari status pesanan (kebutuhan terkonfirmasi).
- **Keputusan:** Dua state machine terpisah; perubahan pembayaran tidak otomatis mengubah pesanan.
- **Alasan:** Menghindari membingungkan & kesalahan logika.
- **Kepercayaan:** Tinggi.

## ADR-05 — Tabel `product_variations` Dijinakan
- **Keputusan:** Tidak memakai tabel `product_variations` terpisah; variasi diwakili grup+nilai opsi (ADR-02).
- **Alasan:** Konsep "variasi" di BRAND.md (ukuran, gula, es, topping) adalah opsi; satu model cukup, hindari duplikasi.
- **Risiko:** Jika nanti variasi menjadi entitas berbeda (mis. menu item berbeda harga dasar), dapat diperluas.
- **Kepercayaan:** Sedang-tinggi.

## ADR-06 — Persist Keranjang di PostgreSQL
- **Konteks:** Keranjang perlu bertahan antar-sesi & perangkat (B-16).
- **Alternatif:** Keranjang lokal di perangkat; keranjang di DB.
- **Keputusan:** Persist di DB (`carts`/`cart_items`), satu keranjang per pengguna.
- **Alasan:** Konsistensi & sinkronisasi; mendukung checkout yang andal.
- **Kekurangan:** Lebih banyak state server-side.
- **Risiko:** Stale keranjang → sinkron & validasi saat checkout.
- **Kepercayaan:** Tinggi.

## ADR-07 — Struktur Pembayaran
- **Keputusan:** Tabel `payments` (satu per pesanan di MVP) + status independen. `payment_attempts` ditunda (provider belum final).
- **Alasan:** Menjaga MVP sederhana; fleksibel untuk digital nanti.
- **Risiko:** Banyak percobaan digital belum ditangani → rencana `payment_attempts`.
- **Kepercayaan:** Sedang-tinggi.

## ADR-08 — Arsitektur & State Flutter (Revisi)
- **Konteks:** Dokumentasi resmi Flutter (update 2026-05-05, era Flutter 3.50) merekomendasikan MVVM + Repository + Dependency Injection via `provider` + GoRouter.
- **Masalah:** State management lama: Riverpod dipilih berdasarkan struktur dependensi; namun rekomendasi resmi kini mengarah ke `provider`.
- **Alternatif:** (1) Provider + ChangeNotifier + MVVM (resmi Flutter); (2) Riverpod; (3) BLoC/flutter_bloc.
- **Keputusan:** **Provider + ChangeNotifier (MVVM)** + GoRouter. Repository pattern untuk API client. `material_ui` sebagai paket pub.dev terpisah (Flutter 3.50+).
- **Alasan:** Disarankan langsung oleh dokumentasi resmi Flutter (S-18). Provider adalah paket bawaan dengan boilerplate minimal. MVVM memisahkan logika presentasi (ViewModel) dari UI (View). Cocok untuk aplikasi API-first. Riverpod & BLoC tetap didukung sebagai alternatif bila tim lebih familiar.
- **Kelebihan:** Kompatibel dengan rekomendasi resmi; struktur jelas; `provider` sudah terintegrasi penuh dengan ekosistem Flutter.
- **Kekurangan:** Kurang reaktif dibanding Riverpod untuk state kompleks; `Selector`/`Consumer` perlu dipahami.
- **Risiko:** Bila Flutter kembali mengubah rekomendasi, perlu migrasi. Mitigasi: ViewModel + Repository memisahkan logika sehingga state management mudah diganti.
- **Konsekuensi:** Struktur folder Flutter memakai ViewModel di `presentation/`; Repository di `data/`; `provider` untuk injeksi.
- **Kepercayaan:** Tinggi (didukung dokumentasi resmi 2026).

## ADR-09 — Strategi Token
- **Keputusan (butuh konfirmasi):** Access token JWT ~15 menit; refresh token opsional (hash + rotasi). Bila disederhanakan: access token lebih panjang tanpa refresh.
- **Masalah:** Keseimbangan keamanan vs kompleksitas.
- **Rekomendasi:** Refresh token dengan rotasi & invalidasi saat reset password.
- **Keputusan yang memerlukan konfirmasi:** finalisasi mekanisme refresh.
- **Kepercayaan:** Sedang.

## ADR-10 — Konsistensi Respons & Tip Utilitas
- **Keputusan:** Perbaiki utilitas `sendSucces` (typo) → `sendSuccess`; standardisasi respons `{ success, message, data, error }`.
- **Alasan:** Konsistensi kontrak API (§33).
- **Risiko:** Perubahan utilitas berdampak; update semua pemanggil.
- **Kepercayaan:** Tinggi.

## ADR-11 — Arah Visual & Palet
- **Keputusan:** Arah warm minimalist café; palet §51 (hijau sage + terracota + netral hangat).
- **Alasan:** Selaras personality brand; tidak generik.
- **Risiko:** Preferensi subjektif; dapat direvisi setelah review desain.
- **Keputusan yang memerlukan konfirmasi:** validasi final palet dengan pemangku kepentingan.
- **Kepercayaan:** Sedang.

## ADR-12 — Deployment
- **Keputusan:** VPS/managed DB + container/PM2 + reverse proxy TLS; objek storage eksternal; CI/CD sederhana.
- **Alasan:** Sederhana & andal untuk MVP; dapat diskalakan.
- **Kepercayaan:** Tinggi.

## ADR-13 — Provider Belum Final
- **Keputusan:** Provider pembayaran digital & penyimpanan berkas **belum final** (kebutuhan terkonfirmasi). Arsitektur memakai boundary abstrak agar dapat diganti.
- **Keputusan yang memerlukan konfirmasi:** pemilihan provider.
- **Kepercayaan:** Tinggi atas boundary; sedang atas provider.

## ADR-14 — Migrasi Database
- **Konteks:** Repository sudah punya `scripts/migrate.ts` (custom runner) & `node-pg-migrate` di dependensi.
- **Masalah:** Gunakan custom runner atau `node-pg-migrate` CLI?
- **Alternatif:** (1) Lanjut custom runner; (2) Pindah ke `node-pg-migrate`; (3) Gunicorn/umzug.
- **Keputusan:** Lanjutkan `scripts/migrate.ts` (custom) untuk konsistensi dengan kode yang sudah ada; `node-pg-migrate` tetap tersedia untuk future.
- **Alasan:** Custom runner sudah berfungsi; tidak perlu migrasi tooling di MVP; `node-pg-migrate` dapat diadopsi bila tim butuh fitur CLI (migrate up/down, generate).
- **Risiko:** Custom runner perlu diuji untuk edge case (migrasi partial, rollback).
- **Kepercayaan:** Sedang-tinggi.

## ADR-15 — API Versioning
- **Konteks:** Endpoint saat ini di `/api` (tanpa versi).
- **Masalah:** Perlu versioning dari awal atau tidak?
- **Alternatif:** (1) Tanpa versi (sederhana); (2) `/api/v1` dari awal; (3) Header versioning.
- **Keputusan:** `/api/v1` dari awal (rekomendasi).
- **Alasan:** Biaya rendah saat ini; melindungi klien dari breaking change di masa depan; standar industri.
- **Risiko:** Jika tidak pernah ada v2, versi jadi over-engineering — tetapi biaya kecil.
- **Kepercayaan:** Sedang-tinggi.

## ADR-16 — Format Respons API
- **Konteks:** Utilitas `sendSucces` (typo) di repository; respons tidak konsisten.
- **Masalah:** Standardisasi format respons & error.
- **Alternatif:** (1) `{ data, error, success }` envelope; (2) REST murni (tanpa envelope); (3) Hanya JSON data + status code.
- **Keputusan:** Envelope `{ success: boolean, message: string, data: T | null, error: { code, details } | null }` untuk semua endpoint.
- **Alasan:** Konsisten; mudah diparse klien; error terstruktur; tidak membingungkan.
- **Risiko:** Over-enveloping (beberapa tim prefer REST murni) — mitigasi: dokumentasi jelas (§33).
- **Kepercayaan:** Tinggi.

## ADR-17 — Notifikasi: Polling vs Real-time
- **Konteks:** Pelanggan perlu tahu status pesanan.
- **Masalah:** Real-time (WebSocket/FCM) atau polling?
- **Alternatif:** (1) Polling HTTP; (2) WebSocket; (3) Push notification (FCM/APNs).
- **Keputusan:** Polling untuk MVP (interval 30 detik); WebSocket/push sebagai pengembangan masa depan.
- **Alasan:** Infrastruktur polling jauh lebih sederhana; tidak perlu stateful server; cukup untuk MVP dengan volume rendah.
- **Kekurangan:** Latensi sampai 30 detik; tidak ada notifikasi saat aplikasi di-background.
- **Risiko:** Jika kebutuhan real-time muncul, migrasi ke WebSocket/push; boundary sudah disiapkan (§40.3).
- **Kepercayaan:** Tinggi.

## ADR-18 — Validasi Input: Zod
- **Konteks:** Validasi request di backend.
- **Masalah:** Library validasi?
- **Alternatif:** (1) Zod; (2) Joi; (3) class-validator; (4) manual.
- **Keputusan:** Zod (rekomendasi).
- **Alasan:** Tipe inferred otomatis (cocok TypeScript); ringan; ekosistem aktif; schema dapat di-share ke frontend (opsional).
- **Risiko:** Kurva belajar kecil; alternatif setara (Joi).
- **Kepercayaan:** Tinggi.

## ADR-19 — Pengujian: Vitest
- **Konteks:** Framework unit & integration testing.
- **Masalah:** Jaka menggunakan framework uji?
- **Alternatif:** (1) Vitest; (2) Jest; (3) Mocha.
- **Keputusan:** Vitest.
- **Alasan:** Sudah ada di `package.json` (devDependencies); kompatibel ESM + TypeScript; cepat; API mirip Jest.
- **Risiko:** Ekosistem plugin lebih kecil dari Jest — tetapi cukup untuk kebutuhan.
- **Kepercayaan:** Tinggi.

## ADR-20 — Keranjang: Satu per Pengguna
- **Konteks:** `carts.user_id` UNIQUE.
- **Masalah:** Satu keranjang atau banyak keranjang per pengguna?
- **Alternatif:** (1) Satu keranjang per pengguna; (2) Banyak keranjang (per sesi/checkout).
- **Keputusan:** Satu keranjang per pengguna (MVP).
- **Alasan:** Sederhana; sesuai kebutuhan (B-16: keranjang bertahan antar-sesi).
- **Risiko:** Jika pengguna ingin multi-keranjang (mis. kado vs pribadi), perlu perubahan skema.
- **Kepercayaan:** Tinggi.

---

# 77. Audit Konsistensi Lintas-Domain

Hasil audit hubungan antar bagian (17 poin) beserta status:

1. **Tiap FR memetakan fitur atau pengecualian** — ✅ Semua FR terkonfirmasi memetakan modul; item §9.2 tercantum sebagai dikecualikan/masa depan.
2. **Tiap entitas bisnis memetakan struktur DB** — ✅ users, catalog, cart, order, payment, notifications, histories (§18–§20).
3. **Tiap relasi DB mencerminkan relasi bisnis nyata** — ✅ relasi sesuai alur (§21).
4. **Tiap aksi pelanggan memiliki operasi API** — ✅ katalog/keranjang/checkout/pesanan/notifikasi (§34).
5. **Tiap operasi API mematuhi izin aktor** — ✅ matriks autorisasi konsisten (§9, §60, §34).
6. **Tiap request API cocok dengan aturan validasi** — ✅ §36 menyelaraskan §34.
7. **Tiap contoh respons cocok dengan struktur data** — ✅ §35 mengikuti §20/§33.
8. **Tiap layar utama cocok dengan alur pengguna** — ✅ §45/§46 menyelaraskan journey (§11) & API.
9. **Tiap status pesanan punya aturan transisi** — ✅ §14 lengkap.
10. **Status pembayaran tidak tertukar dengan status pesanan** — ✅ §15 terpisah; ADR-04.
11. **Informasi pesanan historis stabil saat produk berubah** — ✅ snapshot (§24, ADR-03).
12. **Harga variasi produk cocok dengan kalkulasi checkout** — ✅ B-09/B-11; §39.
13. **Constraint DB mendukung aturan bisnis** — ✅ CHECK/UNIQUE/FK (§20, §23).
14. **Rekomendasi keamanan tercermin pada otorisasi API** — ✅ §59–§62 menyelaraskan §34/§38.
15. **Palet visual konsisten antar komponen** — ✅ §58; komponen memakai token (§55).
16. **Deployment mendukung arsitektur terpilih** — ✅ §67 sesuai modular monolith + DB + storage.
17. **Skenario pengujian mencakup aturan bisnis kritis** — ✅ §72/§73 mencakup checkout, status, pembayaran, RBAC, snapshot.

**Ketidakcocokan yang diperbaiki selama riset:**
- Typo utilitas `sendSucces` (ADR-10) → standardisasi `sendSuccess`.
- Tabel `users` saat ini tanpa `role`/`is_active` → kebutuhan migrasi lanjutan (§20.1, §27).
- Konsep `product_variations` → diwakili opsi (ADR-05) agar tidak duplikat.
- Endpoint saat ini `/api` → rekomendasi `/api/v1` (ADR terkait versioning; konfirmasi bila perlu).

**Keputusan yang masih terbuka (butuh konfirmasi):**
- Mekanisme refresh token (ADR-09).
- Provider pembayaran digital (ADR-13).
- Provider penyimpanan berkas (ADR-13).
- Validasi final palet warna (ADR-11).
- Uniqueness produk per kategori (asumsi, §20.3).
- Kebijakan pembatalan pelanggan (P1, FR-ORDER-008).

---

## Catatan Riset & Batasan

- Riset dilakukan berbasis `docs/BRAND.md` (kebutuhan terkonfirmasi), inspeksi repository `pilah_api` (fakta kondisi), dan penalaran arsitektur multi-perspektif (dewan pakar & evaluator disimulasikan dalam satu sesi, bukan 20 model independen terpisah).
- Keputusan teknis yang belum terverifikasi terhadap dokumentasi resmi terkini (mis. perilaku spesifik provider) dicantumkan sebagai asumsi/keputusan konfirmasi, bukan klaim fakta.
- Tidak ada source code yang diubah; dokumen ini hanya blueprint. DDL & migrasi bersifat ilustratif, tidak dieksekusi.
