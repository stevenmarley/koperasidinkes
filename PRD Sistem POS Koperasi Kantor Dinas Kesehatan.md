# PRD: Sistem POS Koperasi Kantor Dinas Kesehatan

**Versi:** 1.3 (Draft) | **Tanggal:** 14 Oktober 2026 | **Status:** Untuk ditinjau pengurus koperasi

## 1. Ringkasan

Sistem POS (Point of Sale) ini digunakan oleh koperasi kantor Dinas Kesehatan untuk mencatat penjualan barang koperasi (alat tulis kantor/ATK) dan jasa fotocopy, mengelola stok, serta menghasilkan laporan penjualan yang akurat. Sistem menggantikan pencatatan manual (buku/Excel) yang rawan salah, lambat direkap, dan sulit diaudit.

## 2. Latar Belakang dan Masalah

- Pencatatan penjualan masih manual sehingga rawan salah hitung dan selisih kas.
- Stok barang tidak terpantau real-time; barang habis atau menumpuk tanpa diketahui.
- Penjualan kredit/kasbon kepada pegawai sulit dilacak, dan penagihan atau pemotongan gaji sering tidak sinkron.
- Rekap bulanan untuk pengurus dan rapat anggota memakan banyak waktu.
- Tidak ada jejak audit yang jelas siapa mencatat apa.

## 3. Tujuan dan Metrik Keberhasilan

| Tujuan | Metrik | Target (3 bulan setelah rilis) |
| --- | --- | --- |
| Mempercepat transaksi | Waktu rata-rata per transaksi | ≤ 30 detik untuk 3 item |
| Akurasi stok | Selisih stok sistem vs fisik saat opname | ≤ 2% |
| Akurasi kas | Selisih kas harian | ≤ Rp 0 tanpa penjelasan tercatat |
| Efisiensi pelaporan | Waktu menyusun laporan bulanan | ≤ 15 menit (dari berhari-hari) |
| Adopsi | Transaksi tercatat di sistem | ≥ 95% dari seluruh transaksi |

## 4. Pengguna dan Peran

| Peran | Deskripsi | Hak akses utama |
| --- | --- | --- |
| **Kasir** | Petugas yang melayani penjualan | Transaksi, cetak struk, buka/tutup shift, lihat stok |
| **Admin Gudang/Stok** | Mengelola barang dan stok | Master barang, pembelian, penerimaan, opname, retur |
| **Bendahara** | Mengelola keuangan koperasi | Laporan keuangan, kasbon/piutang, rekonsiliasi kas, void/koreksi |
| **Ketua/Pengurus** | Pemantau | Dashboard dan laporan (hanya baca) |
| **Super Admin** | Pengelola sistem | Pengguna, peran, pengaturan, backup |

Pelanggan: pegawai Dinas Kesehatan (anggota koperasi), dan pembeli umum (non-anggota) yang membeli dengan harga jual yang sama; kasbon dapat diberikan kepada anggota dan kepada ruang/bidang, sedangkan pembeli umum hanya membayar tunai.

Saat ini hanya ada satu kasir. Peran Kasir, Admin Gudang/Stok, dan Bendahara dapat dipegang orang yang sama, tetapi pemisahan hak akses tetap disediakan agar mudah ditambah pengguna nanti.

## 5. Ruang Lingkup

### 5.1 Dalam lingkup (MVP)

1. Transaksi penjualan (kasir)
2. Manajemen master barang dan kategori
3. Manajemen stok (pembelian, penerimaan, penyesuaian, opname)
4. Data anggota, data ruang/bidang, dan penjualan kasbon
5. Manajemen shift kasir dan rekonsiliasi kas
6. Laporan dan dashboard
7. Manajemen pengguna, peran, dan log audit

### 5.2 Di luar lingkup MVP (fase berikutnya)

- Modul simpanan pokok/wajib/sukarela dan perhitungan SHU
- Mode multi-kasir (lebih dari satu kasir/PC) dengan server lokal
- Pembayaran QRIS/e-wallet terintegrasi
- Aplikasi anggota (cek saldo kasbon, katalog)
- Multi-cabang

Pembukuan akuntansi (jurnal, neraca, laba rugi) tidak dicakup; laporan dibatasi pada penjualan, stok, dan piutang kasbon.

## 6. Kebutuhan Fungsional

### 6.1 Transaksi Penjualan

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-01 | Kasir dapat menambahkan barang ke keranjang lewat pencarian nama/kode atau tombol cepat barang favorit; scan barcode didukung begitu pemindai tersedia | Wajib |
| FR-02 | Kuantitas dapat diubah; sistem menghitung subtotal dan total otomatis | Wajib |
| FR-03 | Satu harga jual per barang yang berlaku sama untuk anggota dan pembeli umum | Wajib |
| FR-04 | Diskon per item atau per transaksi (nominal/persen), dengan batas dan otorisasi sesuai peran | Sebaiknya |
| FR-05 | Metode pembayaran: tunai, transfer/QRIS manual (dicatat), dan kasbon (anggota atau ruang/bidang) | Wajib |
| FR-06 | Pembayaran tunai menghitung kembalian otomatis | Wajib |
| FR-07 | Pembayaran campuran (split payment) | Opsional |
| FR-08 | Cetak struk ke printer thermal 58/80 mm dan opsi kirim struk digital (PDF/WhatsApp) | Wajib (cetak) |
| FR-09 | Tahan transaksi (hold) dan lanjutkan kemudian | Sebaiknya |
| FR-10 | Pembatalan (void) dan retur penjualan dengan alasan; membutuhkan persetujuan Bendahara untuk transaksi yang sudah ditutup shiftnya | Wajib |
| FR-11 | Nomor transaksi unik dan berurutan (contoh: TRX-20261014-0001) | Wajib |
| FR-12 | Sistem menolak penjualan jika stok tidak cukup (dapat dikonfigurasi: izinkan stok minus atau tidak) | Wajib |

### 6.2 Master Barang

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-20 | CRUD barang: kode/SKU, barcode (opsional sampai pemindai tersedia), nama, kategori, satuan, harga beli, harga jual, stok minimum, status aktif | Wajib |
| FR-21 | Kategori barang dan pemasok (supplier) | Wajib |
| FR-22 | Impor barang massal dari Excel/CSV dan ekspor data | Sebaiknya |
| FR-23 | Riwayat perubahan harga | Sebaiknya |
| FR-24 | Satuan ganda dan konversi (misalnya dus ke pcs) | Opsional |
| FR-25 | Foto barang | Opsional |

**Penetapan Harga Jual**

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-26 | Satu harga jual per barang, berlaku sama untuk anggota dan pembeli umum, dalam Rupiah | Wajib |
| FR-27 | Harga jual dapat diisi manual atau dihitung otomatis dari harga beli dengan margin (%) atau markup (Rp) yang diatur per barang atau per kategori | Wajib |
| FR-28 | Sistem menampilkan margin per barang (harga jual dikurangi harga beli) dan memberi peringatan jika harga jual di bawah harga beli atau HPP | Wajib |
| FR-29 | Saat harga beli berubah pada penerimaan barang, sistem menawarkan pembaruan harga jual sesuai margin yang berlaku; perubahan harga hanya berlaku setelah disetujui Admin Stok/Bendahara | Sebaiknya |
| FR-30a | Pembulatan harga jual (misalnya ke kelipatan Rp 500 atau Rp 1.000) dapat diatur | Sebaiknya |
| FR-30b | Perubahan harga jual hanya berlaku untuk transaksi berikutnya; transaksi lama tetap memakai harga saat terjadi, dan setiap perubahan tercatat di riwayat harga beserta pengguna dan waktunya | Wajib |
| FR-30c | Harga jual dapat dicetak sebagai daftar harga atau label rak, dan diubah massal lewat impor Excel | Opsional |

**Barang dan Jasa Fotocopy**

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-80 | Setiap item memiliki jenis: **Barang** (ber-stok, misalnya ATK) atau **Jasa** (tanpa stok, misalnya fotocopy). Jasa tidak mengurangi stok dan tidak diperiksa ketersediaannya saat dijual | Wajib |
| FR-81 | Jasa fotocopy dijual per lembar; kasir memasukkan jumlah lembar. Harga per lembar dibedakan menurut ukuran kertas (misalnya A4, F4, A3) dan jenis cetak (hitam putih atau warna) sebagai item jasa terpisah | Wajib |
| FR-82 | Harga per lembar dapat bertingkat menurut jumlah lembar (misalnya harga turun di atas jumlah tertentu) | Sebaiknya |
| FR-83 | Jasa lain (print, scan, jilid, laminating) dapat ditambahkan sebagai item jasa | Opsional |
| FR-84 | Pemakaian bahan (kertas, toner) dicatat sebagai stok bahan dan dapat berkurang otomatis per lembar sesuai pemakaian yang diatur, sehingga laba jasa dapat dihitung dari biaya bahan | Sebaiknya |
| FR-85 | Laporan penjualan dan dashboard memisahkan penjualan barang dan penjualan jasa | Wajib |
| FR-86 | Pencatatan angka counter mesin fotocopy per hari untuk dicocokkan dengan jumlah lembar yang tercatat terjual | Opsional |

### 6.3 Manajemen Stok

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-30 | Pencatatan pembelian/penerimaan barang dari pemasok (tanggal, no. faktur, item, harga beli) | Wajib |
| FR-31 | Stok berkurang otomatis saat penjualan dan bertambah saat penerimaan atau retur | Wajib |
| FR-32 | Stok opname: input stok fisik, sistem menghitung selisih dan membuat penyesuaian dengan alasan | Wajib |
| FR-33 | Peringatan stok menipis (di bawah stok minimum) pada dashboard | Wajib |
| FR-34 | Pencatatan stok bahan fotocopy (kertas, toner) dengan peringatan bila menipis | Sebaiknya |
| FR-35 | Kartu stok per barang (riwayat masuk/keluar) | Wajib |
| FR-36 | Retur ke pemasok | Sebaiknya |
| FR-37 | Perhitungan HPP (metode rata-rata tertimbang; FIFO sebagai opsi) | Wajib (rata-rata) |

### 6.4 Anggota, Ruang/Bidang, dan Kasbon

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-40 | Data anggota: NIP, nama, unit/bidang, nomor HP, status aktif, limit kasbon. Data ruang/bidang: nama ruang/bidang, penanggung jawab, status aktif, limit kasbon | Wajib |
| FR-41 | Pencarian anggota (NIP/nama) atau ruang/bidang saat transaksi | Wajib |
| FR-42 | Penjualan kasbon otomatis menambah piutang anggota atau ruang/bidang yang dipilih dan memeriksa limitnya | Wajib |
| FR-43 | Pencatatan pelunasan kasbon (tunai/transfer) | Wajib |
| FR-44 | Rekap piutang per anggota, per ruang/bidang, dan per periode untuk penagihan dalam format Excel/PDF | Wajib |
| FR-45 | Pengingat jatuh tempo kasbon | Opsional |
| FR-46 | Blokir kasbon otomatis bila ada tunggakan melewati batas | Sebaiknya |

### 6.5 Shift dan Kas

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-50 | Buka shift dengan modal awal kas | Wajib |
| FR-51 | Tutup shift: sistem menampilkan total kas seharusnya, kasir mengisi kas fisik, selisih dicatat | Wajib |
| FR-52 | Pencatatan kas masuk/keluar di luar penjualan (biaya operasional, setoran) | Sebaiknya |
| FR-53 | Laporan shift dapat dicetak | Wajib |

### 6.6 Laporan dan Dashboard

| ID | Laporan | Prioritas |
| --- | --- | --- |
| FR-60 | Dashboard: penjualan dan laba kotor (penjualan dikurangi HPP) hari ini, minggu ini, bulan ini; barang terlaris; stok menipis; total piutang | Wajib |
| FR-61 | Laporan penjualan harian/bulanan/rentang tanggal (per kasir, per kategori, per barang, per metode bayar) | Wajib |
| FR-62 | Laporan laba kotor (penjualan dikurangi HPP) | Wajib |
| FR-63 | Laporan stok dan nilai persediaan | Wajib |
| FR-64 | Laporan piutang/kasbon | Wajib |
| FR-65 | Laporan pembelian | Sebaiknya |
| FR-66 | Ekspor ke Excel dan PDF | Wajib |

### 6.7 Pengguna, Keamanan, dan Audit

| ID | Kebutuhan | Prioritas |
| --- | --- | --- |
| FR-70 | Login dengan username dan kata sandi; kontrol akses berbasis peran (RBAC) | Wajib |
| FR-71 | Log audit untuk aksi sensitif: void, retur, perubahan harga, penyesuaian stok, perubahan limit kasbon, penghapusan data | Wajib |
| FR-72 | Data transaksi tidak dapat dihapus permanen; hanya dibatalkan dengan jejak | Wajib |
| FR-73 | Backup otomatis harian dan fitur restore | Wajib |
| FR-74 | Pengaturan koperasi: nama, alamat, logo, footer struk, format nomor transaksi | Wajib |

## 7. Alur Pengguna Utama

**Penjualan tunai:** Kasir login → buka shift → scan/cari barang → (opsional pilih anggota) → pilih metode bayar → input uang diterima → sistem hitung kembalian → cetak struk → stok berkurang otomatis.

**Penjualan kasbon:** Kasir pilih anggota atau ruang/bidang → sistem cek status dan limit → pilih metode kasbon → transaksi tersimpan sebagai piutang → struk dicetak (dengan sisa limit).

**Penerimaan barang:** Admin stok buat penerimaan dari pemasok → input item, jumlah, harga beli → simpan → stok dan HPP diperbarui.

**Tutup shift:** Kasir tutup shift → input kas fisik → sistem menampilkan selisih → laporan shift tercetak → Bendahara memverifikasi.

**Rekap bulanan kasbon:** Bendahara buka laporan piutang periode → hubungi anggota atau penanggung jawab ruang/bidang yang masih berutang → catat pelunasan tunai/transfer.

## 8. Kebutuhan Non-Fungsional

| Aspek | Kebutuhan |
| --- | --- |
| **Kinerja** | Penambahan item ke keranjang < 1 detik; laporan bulanan tampil < 5 detik untuk hingga 100.000 baris transaksi |
| **Ketersediaan** | Berjalan selama jam kerja kantor; target uptime 99% pada jam operasional |
| **Koneksi** | Aplikasi berjalan di server lokal dengan SQLite sehingga transaksi tetap tercatat tanpa internet; yang dibutuhkan hanya jaringan lokal kantor bila diakses dari lebih dari satu PC |
| **Keamanan** | Kata sandi di-hash (bcrypt/argon2), sesi kedaluwarsa otomatis, pembatasan percobaan login, enkripsi disk PC disarankan karena data berada di satu PC |
| **Privasi data** | Data pegawai (NIP, nomor HP, kasbon) hanya dapat diakses peran berwenang; sesuai UU Pelindungan Data Pribadi (UU PDP) |
| **Kegunaan** | Antarmuka dalam Bahasa Indonesia, mudah dipelajari kasir non-teknis dalam < 1 jam pelatihan; mendukung layar sentuh |
| **Kompatibilitas** | Aplikasi desktop pada PC kasir; kompatibel dengan printer thermal ESC/POS dan, bila nanti tersedia, pemindai barcode USB/Bluetooth serta laci kas |
| **Skalabilitas** | Dirancang untuk 1 lokasi, ± 500 anggota, ± 1.000 SKU, ± 200 transaksi per hari, dengan satu server aplikasi sebagai satu-satunya penulis ke SQLite |
| **Pemeliharaan** | Backup harian, log kesalahan, dokumentasi pengguna dan teknis |
| **Audit** | Seluruh perubahan data penting tercatat beserta pengguna, waktu, dan nilai sebelum/sesudah |

## 9. Model Data (Tingkat Tinggi)

- **Pengguna** (id, username, peran, status)
- **Anggota** (id, NIP, nama, unit, no. HP, limit kasbon, status)
- **RuangBidang** (id, nama ruang/bidang, penanggung jawab, limit kasbon, status)
- **Kategori**, **Pemasok**
- **Barang** (id, SKU, barcode, nama, kategori, jenis (barang/jasa), satuan, harga beli, harga jual, stok minimum, aktif)
- **MutasiStok** (id, barang, jenis \[masuk/keluar/penyesuaian/retur\], jumlah, referensi, waktu)
- **Pembelian** dan **ItemPembelian**
- **Penjualan** (id, no. transaksi, waktu, kasir, anggota/ruang-bidang, total, diskon, metode bayar, status) dan **ItemPenjualan**
- **Pembayaran** (id, penjualan, metode, jumlah)
- **Piutang/Kasbon** (id, anggota atau ruang/bidang, penjualan, jumlah, terbayar, status, jatuh tempo) dan **PelunasanKasbon**
- **Shift** (id, kasir, waktu buka/tutup, modal awal, kas sistem, kas fisik, selisih)
- **LogAudit** (id, pengguna, aksi, entitas, nilai lama/baru, waktu)

## 10. Rekomendasi Teknis (Non-Mengikat)

- **Bentuk aplikasi:** Next.js (App Router, TypeScript) dengan Route Handlers/Server Actions untuk logika server, dan Tailwind CSS untuk antarmuka kasir. Dikirim sebagai aplikasi desktop (Electron) untuk satu kasir di satu PC; kodenya tetap aplikasi Next.js sehingga bisa dijalankan sebagai server lokal bila nanti ada lebih dari satu kasir.
- **Hosting:** PC kasir lokal; seluruh data tersimpan di PC tersebut dan tidak dikirim ke cloud. Tidak memakai server atau VPS.
- **Basis data:** SQLite (mode WAL) lewat better-sqlite3 dengan ORM Drizzle atau Prisma. Nilai uang disimpan sebagai bilangan bulat Rupiah (tanpa desimal) dan seluruh perubahan skema memakai migrasi.
- **Perangkat keras minimum:** PC kasir dan printer thermal (sudah ada); pemindai barcode (ditambahkan kemudian); laci kas dan UPS opsional.

**Arsitektur Next.js + SQLite dan jalur ke aplikasi desktop**

| Aspek | Keputusan | Catatan |
| --- | --- | --- |
| Basis data | Satu berkas SQLite lokal (misalnya `koperasi.db`) di folder data pengguna pada PC kasir | Cukup untuk satu kasir dan sekitar 200 transaksi per hari; semua data tetap di PC, tidak ada cloud |
| Bentuk aplikasi | **Electron** membungkus Next.js (output `standalone`): proses utama menjalankan server Next.js lokal lalu membuka jendela aplikasi | Electron dipilih karena menjalankan Node.js penuh sehingga API route dan better-sqlite3 dipakai tanpa diubah; modul native perlu di-rebuild untuk Electron |
| Alternatif desktop | Tauri | Lebih ringan, tetapi Next.js dengan API route membutuhkan server Node sebagai sidecar atau harus diubah menjadi static export; lebih rumit untuk tim kecil |
| Cetak struk | ESC/POS langsung dari proses utama (misalnya node-thermal-printer) ke printer thermal yang sudah ada, tanpa dialog cetak | Sediakan lapisan `PrinterService`; cetak lewat dialog sistem sebagai cadangan. Model dan koneksi printer (USB/Bluetooth, 58/80 mm) perlu dikonfirmasi |
| Pemindai barcode | Belum ada; kolom pencarian barang menerima input pemindai (pemindai USB umumnya bekerja seperti keyboard: kode lalu Enter) | Kolom barcode sudah ada di data barang, sehingga pemindai tinggal dipasang tanpa ubah kode; sebelum itu kasir memakai pencarian nama/kode dan tombol cepat |
| Multi-kasir (nanti) | Aplikasi yang sama dijalankan sebagai server lokal di satu PC dan kasir lain mengakses lewat browser | Di luar MVP; SQLite hanya melayani satu penulis sehingga semua akses harus lewat satu server aplikasi |
| Backup | Salin berkas SQLite memakai API backup SQLite (bukan menyalin berkas saat sedang ditulis), terjadwal harian ke folder lain atau flash disk, retensi 30 hari | Sediakan tombol backup dan restore di menu pengaturan; data hanya di satu PC sehingga backup eksternal wajib |
| Otentikasi | Login lokal dengan kata sandi ter-hash (argon2/bcrypt) | Berjalan tanpa internet |
| Pembaruan aplikasi | Installer versi baru atau pembaruan otomatis | Migrasi basis data berjalan otomatis saat aplikasi dimulai, didahului backup otomatis |

**Prinsip agar mudah dipindah ke desktop:** logika bisnis (stok, HPP, kasbon, shift) ditaruh di lapisan layanan terpisah dari komponen UI; lokasi berkas database dan pengaturan perangkat dibaca dari konfigurasi lingkungan; hindari ketergantungan pada layanan cloud untuk fitur inti; dan jangan memakai fitur Next.js yang hanya tersedia di platform tertentu (misalnya Edge runtime atau penyimpanan khusus Vercel).

## 11. Rencana Rilis

| Fase | Cakupan | Perkiraan durasi |
| --- | --- | --- |
| **Fase 0: Persiapan** | Konfirmasi kebutuhan, pengumpulan data barang dan anggota, pemilihan perangkat | 1–2 minggu |
| **Fase 1: MVP** | Transaksi tunai dan kasbon, master barang, data anggota, stok dasar, shift, struk, aplikasi desktop (Electron), laporan penjualan dan stok | 6–8 minggu |
| **Fase 2: Penyempurnaan** | Pelunasan kasbon, laporan piutang, laba kotor, log audit lengkap, impor/ekspor Excel | 3–4 minggu |
| **Fase 3: Uji dan Go-live** | UAT bersama kasir dan bendahara, pelatihan, migrasi data, masa paralel dengan sistem lama (2 minggu) | 2–3 minggu |
| **Fase 4: Pengembangan lanjutan** | Dukungan pemindai barcode, simpanan dan SHU, QRIS, mode multi-kasir (server lokal) | Menyesuaikan |

## 12. Kriteria Penerimaan (UAT)

1. Kasir dapat menyelesaikan transaksi tunai dan kasbon lengkap dengan struk tanpa bantuan teknis.
2. Stok berubah sesuai transaksi, penerimaan, dan opname; kartu stok konsisten.
3. Kas sistem dan kas fisik pada tutup shift dapat direkonsiliasi.
4. Laporan penjualan, stok, dan piutang sesuai dengan data uji yang dihitung manual.
5. Peran yang tidak berwenang tidak dapat mengakses fitur terbatas.
6. Backup dapat dibuat dan dipulihkan dengan sukses.

## 13. Asumsi dan Ketergantungan

- Pengurus koperasi menyediakan daftar barang, harga, dan data anggota awal.
- PC kasir dan printer thermal sudah tersedia, pemindai barcode ditambahkan kemudian, dan listrik cukup stabil.
- Koperasi memiliki kebijakan jelas mengenai kasbon (limit, jatuh tempo, mekanisme penagihan).
- Pengelolaan data pegawai disetujui oleh pimpinan dinas.

## 14. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Kasir sulit beradaptasi | Adopsi rendah | Pelatihan singkat, antarmuka sederhana, masa paralel |
| Data barang awal tidak lengkap | Stok dan laporan tidak akurat | Impor Excel, opname awal sebelum go-live |
| Listrik padam atau PC rusak | Transaksi terhenti | Backup harian ke flash disk/folder lain, UPS |
| Penyalahgunaan void/diskon | Kebocoran kas | Otorisasi bertingkat, log audit, laporan void |
| Kasbon macet | Arus kas terganggu | Limit kasbon, blokir otomatis, rekap rutin untuk penagihan |
| Kebocoran data pegawai | Pelanggaran privasi | RBAC, enkripsi, backup aman |

## 15. Pertanyaan Terbuka

**Keputusan yang sudah diambil**

| Topik | Keputusan |
| --- | --- |
| Jenis penjualan | Tunai dan kasbon, keduanya masuk MVP; yang dijual hanya ATK (barang) dan jasa fotocopy, tanpa makanan/minuman |
| Pembeli | Anggota, ruang/bidang, dan pembeli umum dengan harga jual yang sama; kasbon untuk anggota dan ruang/bidang, pembeli umum tunai |
| Jumlah kasir | Satu kasir |
| Perangkat | PC dan printer sudah ada; pemindai barcode belum ada dan ditambahkan kemudian |
| Penyimpanan data | Lokal di PC (SQLite), tanpa cloud |
| Bentuk aplikasi | Aplikasi desktop untuk satu kasir |
| Potong gaji | Tidak ada; pelunasan kasbon dilakukan tunai/transfer |
| Laporan | Penjualan, laba kotor (juga tampil di dashboard), dan stok, ditambah piutang kasbon |

**Pertanyaan yang masih terbuka**

1. Sistem operasi PC kasir (Windows atau lainnya) dan spesifikasinya?
2. Model printer thermal yang dimiliki (lebar 58/80 mm, koneksi USB atau Bluetooth)?
3. Siapa pemilik produk (pengambil keputusan) dan penanggung jawab anggaran? Belum ditentukan.
4. Kebijakan kasbon: limit per anggota dan per ruang/bidang, jatuh tempo, dan tindakan bila menunggak? Apakah kasbon ruang/bidang dicatat atas nama ruang dengan satu penanggung jawab, dan apakah pembeli umum hanya boleh tunai?
5. Apakah daftar barang dan data anggota awal sudah tersedia dalam Excel?
6. Tarif fotocopy: apa saja ukuran kertas dan jenis cetak (hitam putih/warna), apakah harga per lembar berbeda menurut jumlah lembar, dan apakah ada jasa lain (print, scan, jilid)? Apakah pemakaian kertas dan toner perlu dicatat sebagai stok bahan?
7. Laba di dashboard dihitung sebagai laba kotor (penjualan dikurangi HPP, sehingga harga beli wajib diisi); apakah biaya operasional juga perlu dikurangkan untuk menampilkan laba bersih?
