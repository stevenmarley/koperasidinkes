import bcrypt from "bcryptjs";
import { db } from "./index";
import {
  users,
  categories,
  products,
  members,
  departments,
  systemSettings,
} from "./schema";

export async function runSeed() {
  console.log("🌱 Menjalankan seeding database Koperasi Dinkes...");

  // 1. Seed Pengguna Default
  const adminPassword = await bcrypt.hash("admin123", 10);
  const kasirPassword = await bcrypt.hash("kasir123", 10);
  const bendaharaPassword = await bcrypt.hash("bendahara123", 10);

  const existingUsers = db.select().from(users).all();
  if (existingUsers.length === 0) {
    db.insert(users).values([
      {
        username: "admin",
        passwordHash: adminPassword,
        nama: "Super Administrator",
        role: "superadmin",
        isActive: 1,
      },
      {
        username: "kasir",
        passwordHash: kasirPassword,
        nama: "Kasir Koperasi",
        role: "kasir",
        isActive: 1,
      },
      {
        username: "bendahara",
        passwordHash: bendaharaPassword,
        nama: "Bendahara Koperasi",
        role: "bendahara",
        isActive: 1,
      },
    ]).run();
    console.log("✓ Pengguna awal berhasil dibuat.");
  }

  // 2. Seed Kategori Default
  const existingCategories = db.select().from(categories).all();
  if (existingCategories.length === 0) {
    db.insert(categories).values([
      { nama: "Alat Tulis Kantor (ATK)", deskripsi: "Pena, buku, map, pensil, dll." },
      { nama: "Jasa Fotocopy & Cetak", deskripsi: "Fotocopy hitam putih, warna, jilid" },
      { nama: "Kertas & Media Cetak", deskripsi: "HVS A4, F4, kertas continuous" },
      { nama: "Perlengkapan Kantor", deskripsi: "Stapler, gunting, cutter, isolasi" },
    ]).run();
    console.log("✓ Kategori awal berhasil dibuat.");
  }

  const catList = db.select().from(categories).all();
  const atkCat = catList.find((c) => c.nama.includes("Alat Tulis"));
  const fcCat = catList.find((c) => c.nama.includes("Jasa Fotocopy"));
  const kertasCat = catList.find((c) => c.nama.includes("Kertas"));

  // 3. Seed Barang & Jasa Fotocopy
  const existingProducts = db.select().from(products).all();
  if (existingProducts.length === 0) {
    db.insert(products).values([
      // Barang ATK (memiliki stok fisik)
      {
        sku: "ATK-001",
        barcode: "8992753112211",
        nama: "Pulpen Gel Snowman V5 Hitam",
        kategoriId: atkCat?.id,
        jenis: "barang",
        satuan: "pcs",
        hargaBeli: 2500,
        hargaJual: 3500,
        stok: 60,
        stokMinimum: 10,
        isFavorite: 1,
      },
      {
        sku: "ATK-002",
        barcode: "8992753112228",
        nama: "Pulpen Standard AE7 0.5 Hitam",
        kategoriId: atkCat?.id,
        jenis: "barang",
        satuan: "pcs",
        hargaBeli: 1800,
        hargaJual: 2500,
        stok: 100,
        stokMinimum: 15,
        isFavorite: 1,
      },
      {
        sku: "ATK-003",
        barcode: "8991389220014",
        nama: "Buku Tulis Sinar Dunia 38 Lembar",
        kategoriId: atkCat?.id,
        jenis: "barang",
        satuan: "pcs",
        hargaBeli: 3500,
        hargaJual: 5000,
        stok: 40,
        stokMinimum: 10,
        isFavorite: 1,
      },
      {
        sku: "KTS-001",
        barcode: "8993214550012",
        nama: "Kertas HVS PaperOne A4 70gr",
        kategoriId: kertasCat?.id,
        jenis: "barang",
        satuan: "rim",
        hargaBeli: 46000,
        hargaJual: 55000,
        stok: 25,
        stokMinimum: 5,
        isFavorite: 1,
      },
      {
        sku: "KTS-002",
        barcode: "8993214550029",
        nama: "Kertas HVS PaperOne F4 70gr",
        kategoriId: kertasCat?.id,
        jenis: "barang",
        satuan: "rim",
        hargaBeli: 49000,
        hargaJual: 60000,
        stok: 20,
        stokMinimum: 5,
        isFavorite: 1,
      },
      {
        sku: "ATK-004",
        barcode: "8998866110034",
        nama: "Correction Tape Joyko CT-522",
        kategoriId: atkCat?.id,
        jenis: "barang",
        satuan: "pcs",
        hargaBeli: 5000,
        hargaJual: 7500,
        stok: 30,
        stokMinimum: 5,
        isFavorite: 1,
      },
      {
        sku: "ATK-005",
        barcode: "8998866110041",
        nama: "Map Snelhefter Kertas Folio",
        kategoriId: atkCat?.id,
        jenis: "barang",
        satuan: "pcs",
        hargaBeli: 1200,
        hargaJual: 2000,
        stok: 150,
        stokMinimum: 20,
        isFavorite: 0,
      },

      // Jasa Fotocopy & Cetak (tanpa stok fisik)
      {
        sku: "JSA-001",
        barcode: null,
        nama: "Fotocopy A4 Hitam Putih (per lembar)",
        kategoriId: fcCat?.id,
        jenis: "jasa",
        satuan: "lembar",
        hargaBeli: 150, // Perkiraan biaya kertas & toner
        hargaJual: 350,
        stok: 0,
        stokMinimum: 0,
        isFavorite: 1,
      },
      {
        sku: "JSA-002",
        barcode: null,
        nama: "Fotocopy F4 Hitam Putih (per lembar)",
        kategoriId: fcCat?.id,
        jenis: "jasa",
        satuan: "lembar",
        hargaBeli: 175,
        hargaJual: 400,
        stok: 0,
        stokMinimum: 0,
        isFavorite: 1,
      },
      {
        sku: "JSA-003",
        barcode: null,
        nama: "Fotocopy A3 Hitam Putih (per lembar)",
        kategoriId: fcCat?.id,
        jenis: "jasa",
        satuan: "lembar",
        hargaBeli: 350,
        hargaJual: 1000,
        stok: 0,
        stokMinimum: 0,
        isFavorite: 0,
      },
      {
        sku: "JSA-004",
        barcode: null,
        nama: "Print / Fotocopy Warna A4 (per lembar)",
        kategoriId: fcCat?.id,
        jenis: "jasa",
        satuan: "lembar",
        hargaBeli: 600,
        hargaJual: 1500,
        stok: 0,
        stokMinimum: 0,
        isFavorite: 1,
      },
      {
        sku: "JSA-005",
        barcode: null,
        nama: "Jilid Lakban & Mika Biasa",
        kategoriId: fcCat?.id,
        jenis: "jasa",
        satuan: "buku",
        hargaBeli: 1500,
        hargaJual: 4000,
        stok: 0,
        stokMinimum: 0,
        isFavorite: 0,
      },
    ]).run();
    console.log("✓ Produk & Jasa awal berhasil dibuat.");
  }

  // 4. Seed Anggota Default (Pegawai Dinkes)
  const existingMembers = db.select().from(members).all();
  if (existingMembers.length === 0) {
    db.insert(members).values([
      {
        nip: "198501152010011002",
        nama: "dr. Hendra Wijaya, Sp.A",
        unitKerja: "Bidang Pelayanan Kesehatan",
        noHp: "081234567890",
        limitKasbon: 500000,
        isActive: 1,
      },
      {
        nip: "199008222015032004",
        nama: "Siti Aminah, S.Kep",
        unitKerja: "Subbag Kepegawaian & Umum",
        noHp: "081398765432",
        limitKasbon: 500000,
        isActive: 1,
      },
      {
        nip: "198804122012121003",
        nama: "Rian Pratama, S.Farm, Apt.",
        unitKerja: "Seksi Kefarmasian & Alkes",
        noHp: "082155667788",
        limitKasbon: 750000,
        isActive: 1,
      },
    ]).run();
    console.log("✓ Data Anggota awal berhasil dibuat.");
  }

  // 5. Seed Ruang / Bidang Default
  const existingDepts = db.select().from(departments).all();
  if (existingDepts.length === 0) {
    db.insert(departments).values([
      {
        namaRuang: "Sekretariat Dinas Kesehatan",
        penanggungJawab: "Ibu Nurul Hidayah, S.Sos",
        noHpPj: "081122334455",
        limitKasbon: 1500000,
        isActive: 1,
      },
      {
        namaRuang: "Bidang Pencegahan & Pengendalian Penyakit (P2P)",
        penanggungJawab: "Bpk. Bambang Sutrisno, SKM",
        noHpPj: "081266778899",
        limitKasbon: 1000000,
        isActive: 1,
      },
      {
        namaRuang: "Bidang Kesehatan Masyarakat (Kesmas)",
        penanggungJawab: "drg. Maya Kartika, M.Kes",
        noHpPj: "081344556677",
        limitKasbon: 1000000,
        isActive: 1,
      },
    ]).run();
    console.log("✓ Data Ruang/Bidang awal berhasil dibuat.");
  }

  // 6. Seed Pengaturan Koperasi
  const existingSettings = db.select().from(systemSettings).all();
  if (existingSettings.length === 0) {
    db.insert(systemSettings).values([
      {
        key: "coop_name",
        value: "Koperasi Jasa Syariah Dinas Kesehatan Pidie",
        description: "Nama resmi koperasi yang tercetak di struk dan kop laporan",
      },
      {
        key: "coop_address",
        value: "Jl. Kesehatan No. 10, Lantai 1 Gedung Dinas Kesehatan",
        description: "Alamat fisik koperasi",
      },
      {
        key: "coop_phone",
        value: "021-87654321 / 0812-9988-7766",
        description: "Nomor kontak operasional koperasi",
      },
      {
        key: "receipt_footer",
        value: "Terima kasih atas kunjungan Anda. Belanja di koperasi memajukan kesejahteraan bersama.",
        description: "Pesan penutup di bagian bawah struk",
      },
      {
        key: "printer_width",
        value: "58mm",
        description: "Lebar kertas printer thermal kasir (58mm atau 80mm)",
      },
      {
        key: "allow_negative_stock",
        value: "false",
        description: "Izinkan transaksi jika stok barang fisik di sistem 0 atau minus",
      },
    ]).run();
    console.log("✓ Pengaturan sistem awal berhasil dibuat.");
  }

  console.log("🎉 Seeding database selesai!");
}

// Jalankan otomatis jika dipanggil langsung via CLI: node / tsx
if (require.main === module) {
  runSeed().catch((err) => {
    console.error("❌ Gagal melakukan seeding:", err);
    process.exit(1);
  });
}
