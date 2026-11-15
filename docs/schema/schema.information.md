1. users — Data Pengguna
Menyimpan data akun pengguna yang terdiri dari Pemilik UMKM (owner) dan Pemasok (supplier). Data yang disimpan meliputi nama pengguna, email, password yang sudah di-hash, nomor telepon, peran pengguna, status akun, serta waktu pembuatan dan pembaruan akun.

2. business_profiles — Profil Usaha
Menyimpan informasi dasar usaha milik pengguna, baik Pemilik UMKM maupun Pemasok. Data yang disimpan meliputi nama usaha, deskripsi, jenis usaha, kategori usaha, tanggal berdiri, informasi kontak, alamat lengkap, kecamatan, kota, provinsi, kode pos, serta foto atau logo usaha.

3. business_information — Informasi dan Perkembangan Usaha
Menyimpan informasi tambahan mengenai usaha milik Pemilik UMKM maupun Pemasok. Data yang disimpan meliputi cerita usaha, bidang usaha, produk utama, tahun berdiri, rata-rata pendapatan bulanan, jumlah karyawan, serta tujuan pengembangan usaha.

4. categories — Kategori Produk
Menyimpan kategori bahan baku yang dibuat dan dikelola oleh Pemasok. Setiap kategori dimiliki oleh Pemasok tertentu. Contohnya kategori tepung, minyak, gula, daging, dan bahan baku lainnya.

5. product_units — Satuan Produk
Menyimpan daftar satuan yang digunakan untuk produk bahan baku. Data meliputi nama satuan, singkatan, dan deskripsi. Contohnya kilogram (kg), gram (g), liter (L), mililiter (ml), pieces (pcs), pack, dan dus.

6. products — Data Produk
Menyimpan informasi bahan baku yang ditawarkan oleh Pemasok. Data meliputi kode produk, nama produk, kategori, satuan, deskripsi, harga, jumlah stok, jumlah minimum pemesanan, foto produk, serta status ketersediaan produk.

7. orders — Data Pesanan
Menyimpan informasi utama pemesanan yang dilakukan oleh Pemilik UMKM kepada Pemasok. Data meliputi nomor pesanan, identitas pembeli dan pemasok, status pesanan, total harga, catatan pesanan, waktu pemesanan, serta waktu pesanan diselesaikan.

8. order_items — Detail Pesanan
Menyimpan rincian produk yang terdapat dalam suatu pesanan. Data meliputi nama produk, satuan, harga per satuan, jumlah yang dipesan, dan subtotal harga. Tabel ini memungkinkan satu pesanan berisi beberapa produk sekaligus.

9. product_stock_movements — Riwayat Perubahan Stok
Mencatat setiap perubahan jumlah stok produk milik Pemasok. Perubahan tersebut meliputi pencatatan stok awal, penambahan stok, penyesuaian stok, pengurangan stok akibat pesanan, serta pengembalian stok akibat pesanan yang dibatalkan atau ditolak.

10. order_status_histories — Riwayat Status Pesanan
Mencatat setiap perubahan status pesanan dari waktu ke waktu. Data meliputi status sebelumnya, status terbaru, pengguna yang melakukan perubahan, catatan perubahan, serta waktu perubahan status. Dengan tabel ini, riwayat perjalanan pesanan dapat diketahui oleh Pemilik UMKM maupun Pemasok.