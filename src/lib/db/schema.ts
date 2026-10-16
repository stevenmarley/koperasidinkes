import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { relations, sql } from "drizzle-orm";

// ==========================================
// 1. PENGGUNA & RBAC (Role-Based Access Control)
// ==========================================
export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  nama: text("nama").notNull(),
  role: text("role", {
    enum: ["kasir", "admin_gudang", "bendahara", "pengurus", "superadmin"],
  }).notNull(),
  isActive: integer("is_active").notNull().default(1),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

// ==========================================
// 2. MASTER ANGGOTA & RUANG/BIDANG
// ==========================================
export const members = sqliteTable(
  "members",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nip: text("nip").notNull().unique(),
    nama: text("nama").notNull(),
    unitKerja: text("unit_kerja"),
    noHp: text("no_hp"),
    limitKasbon: integer("limit_kasbon").notNull().default(500000), // Plafon kasbon default Rp 500.000
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_members_nip").on(table.nip),
    index("idx_members_nama").on(table.nama),
  ]
);

export const departments = sqliteTable(
  "departments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    namaRuang: text("nama_ruang").notNull().unique(),
    penanggungJawab: text("penanggung_jawab").notNull(),
    noHpPj: text("no_hp_pj"),
    limitKasbon: integer("limit_kasbon").notNull().default(1000000), // Plafon kasbon ruangan default Rp 1.000.000
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_departments_nama").on(table.namaRuang),
  ]
);

// ==========================================
// 3. MASTER KATEGORI & PEMASOK
// ==========================================
export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nama: text("nama").notNull().unique(),
  deskripsi: text("deskripsi"),
  isActive: integer("is_active").notNull().default(1),
});

export const suppliers = sqliteTable("suppliers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nama: text("nama").notNull(),
  kontakPerson: text("kontak_person"),
  telepon: text("telepon"),
  alamat: text("alamat"),
  isActive: integer("is_active").notNull().default(1),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ==========================================
// 4. MASTER BARANG & JASA (FOTOCOPY)
// ==========================================
export const products = sqliteTable(
  "products",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    sku: text("sku").notNull().unique(),
    barcode: text("barcode").unique(),
    nama: text("nama").notNull(),
    kategoriId: integer("kategori_id").references(() => categories.id),
    // jenis: 'barang' (mengurangi stok fisik) atau 'jasa' (fotocopy, print, dll. tanpa stok)
    jenis: text("jenis", { enum: ["barang", "jasa"] }).notNull().default("barang"),
    satuan: text("satuan").notNull().default("pcs"), // pcs, lembar, rim, pack, dus, dll.
    hargaBeli: integer("harga_beli").notNull().default(0), // HPP per unit (dalam Rupiah bulat)
    hargaJual: integer("harga_jual").notNull().default(0), // Harga jual seragam anggota & umum
    stok: integer("stok").notNull().default(0), // Jumlah stok fisik (0 untuk jasa)
    stokMinimum: integer("stok_minimum").notNull().default(5), // Batas peringatan stok menipis
    isFavorite: integer("is_favorite").notNull().default(0), // Tombol cepat di layar POS
    isActive: integer("is_active").notNull().default(1),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_products_sku").on(table.sku),
    index("idx_products_barcode").on(table.barcode),
    index("idx_products_nama").on(table.nama),
    index("idx_products_kategori").on(table.kategoriId),
  ]
);

// Riwayat perubahan harga jual & beli barang
export const priceHistory = sqliteTable(
  "price_history",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    hargaBeliLama: integer("harga_beli_lama").notNull(),
    hargaBeliBaru: integer("harga_beli_baru").notNull(),
    hargaJualLama: integer("harga_jual_lama").notNull(),
    hargaJualBaru: integer("harga_jual_baru").notNull(),
    alasan: text("alasan"),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_price_history_product").on(table.productId),
  ]
);

// ==========================================
// 5. SHIFT KASIR & REKONSILIASI KAS
// ==========================================
export const shifts = sqliteTable(
  "shifts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    kasirId: integer("kasir_id")
      .notNull()
      .references(() => users.id),
    waktuBuka: text("waktu_buka").notNull(),
    waktuTutup: text("waktu_tutup"),
    modalAwal: integer("modal_awal").notNull().default(0),
    totalKasSistem: integer("total_kas_sistem").default(0),
    totalKasFisik: integer("total_kas_fisik"),
    selisihKas: integer("selisih_kas").default(0),
    status: text("status", { enum: ["buka", "tutup"] }).notNull().default("buka"),
    catatan: text("catatan"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_shifts_kasir").on(table.kasirId),
    index("idx_shifts_status").on(table.status),
  ]
);

// Arus kas shift di luar penjualan (kas masuk/kas keluar operasional)
export const shiftCashMovements = sqliteTable("shift_cash_movements", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  shiftId: integer("shift_id")
    .notNull()
    .references(() => shifts.id),
  jenis: text("jenis", { enum: ["masuk", "keluar"] }).notNull(),
  nominal: integer("nominal").notNull(),
  keterangan: text("keterangan").notNull(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

// ==========================================
// 6. TRANSAKSI PENJUALAN (POS)
// ==========================================
export const transactions = sqliteTable(
  "transactions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    noTransaksi: text("no_transaksi").notNull().unique(), // Contoh: TRX-20261014-0001
    waktu: text("waktu").notNull(),
    shiftId: integer("shift_id").references(() => shifts.id),
    kasirId: integer("kasir_id")
      .notNull()
      .references(() => users.id),
    customerType: text("customer_type", {
      enum: ["umum", "anggota", "ruang_bidang"],
    }).notNull().default("umum"),
    memberId: integer("member_id").references(() => members.id),
    departmentId: integer("department_id").references(() => departments.id),
    namaPelanggan: text("nama_pelanggan"), // Nama manual jika umum atau catatan
    subtotal: integer("subtotal").notNull().default(0),
    diskonNominal: integer("diskon_nominal").notNull().default(0),
    totalAkhir: integer("total_akhir").notNull().default(0),
    metodeBayar: text("metode_bayar", {
      enum: ["tunai", "transfer", "kasbon", "split"],
    }).notNull(),
    status: text("status", { enum: ["selesai", "void"] }).notNull().default("selesai"),
    alasanVoid: text("alasan_void"),
    voidByUserId: integer("void_by_user_id").references(() => users.id),
    voidAt: text("void_at"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_trx_no").on(table.noTransaksi),
    index("idx_trx_waktu").on(table.waktu),
    index("idx_trx_shift").on(table.shiftId),
    index("idx_trx_kasir").on(table.kasirId),
    index("idx_trx_member").on(table.memberId),
    index("idx_trx_department").on(table.departmentId),
  ]
);

export const transactionItems = sqliteTable(
  "transaction_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    transactionId: integer("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    namaProduk: text("nama_produk").notNull(), // Snapshot nama barang saat dijual
    jenis: text("jenis", { enum: ["barang", "jasa"] }).notNull(),
    hargaBeliSatuan: integer("harga_beli_satuan").notNull().default(0), // Snapshot HPP untuk hitung laba kotor
    hargaJualSatuan: integer("harga_jual_satuan").notNull().default(0),
    jumlah: integer("jumlah").notNull().default(1),
    diskon: integer("diskon").notNull().default(0),
    subtotal: integer("subtotal").notNull().default(0),
    catatan: text("catatan"), // Catatan lembar/spesifikasi (misal: "A4 Hitam Putih 2 sisi")
  },
  (table) => [
    index("idx_trx_items_trx").on(table.transactionId),
    index("idx_trx_items_product").on(table.productId),
  ]
);

export const transactionPayments = sqliteTable(
  "transaction_payments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    transactionId: integer("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    metodeBayar: text("metode_bayar", {
      enum: ["tunai", "transfer", "kasbon"],
    }).notNull(),
    nominal: integer("nominal").notNull(),
    uangDiterima: integer("uang_diterima").default(0), // Untuk pembayaran tunai
    kembalian: integer("kembalian").default(0), // Untuk pembayaran tunai
    referensiTransfer: text("referensi_transfer"), // No referensi/bukti transfer
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_trx_payments_trx").on(table.transactionId),
  ]
);

// ==========================================
// 7. PIUTANG & KASBON (ANGGOTA & RUANG/BIDANG)
// ==========================================
export const receivables = sqliteTable(
  "receivables",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    transactionId: integer("transaction_id")
      .notNull()
      .references(() => transactions.id),
    borrowerType: text("borrower_type", {
      enum: ["anggota", "ruang_bidang"],
    }).notNull(),
    memberId: integer("member_id").references(() => members.id),
    departmentId: integer("department_id").references(() => departments.id),
    totalPiutang: integer("total_piutang").notNull(),
    totalTerbayar: integer("total_terbayar").notNull().default(0),
    sisaPiutang: integer("sisa_piutang").notNull(),
    status: text("status", {
      enum: ["belum_lunas", "lunas", "void"],
    }).notNull().default("belum_lunas"),
    jatuhTempo: text("jatuh_tempo"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_receivables_trx").on(table.transactionId),
    index("idx_receivables_member").on(table.memberId),
    index("idx_receivables_dept").on(table.departmentId),
    index("idx_receivables_status").on(table.status),
  ]
);

export const receivablePayments = sqliteTable(
  "receivable_payments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    receivableId: integer("receivable_id")
      .notNull()
      .references(() => receivables.id),
    noPelunasan: text("no_pelunasan").notNull().unique(), // Contoh: PAY-20261014-0001
    tanggal: text("tanggal").notNull(),
    nominalBayar: integer("nominal_bayar").notNull(),
    metodeBayar: text("metode_bayar", {
      enum: ["tunai", "transfer"],
    }).notNull(),
    referensiTransfer: text("referensi_transfer"),
    kasirId: integer("kasir_id")
      .notNull()
      .references(() => users.id),
    catatan: text("catatan"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_rec_payments_rec").on(table.receivableId),
  ]
);

// ==========================================
// 8. MANAJEMEN PENGADAAN & STOK
// ==========================================
export const purchases = sqliteTable(
  "purchases",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    noFaktur: text("no_faktur").notNull(),
    supplierId: integer("supplier_id").references(() => suppliers.id),
    tanggal: text("tanggal").notNull(),
    totalNominal: integer("total_nominal").notNull().default(0),
    status: text("status", { enum: ["draft", "selesai", "dibatalkan"] })
      .notNull()
      .default("selesai"),
    catatan: text("catatan"),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_purchases_faktur").on(table.noFaktur),
    index("idx_purchases_supplier").on(table.supplierId),
  ]
);

export const purchaseItems = sqliteTable(
  "purchase_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    purchaseId: integer("purchase_id")
      .notNull()
      .references(() => purchases.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    jumlah: integer("jumlah").notNull(),
    hargaBeliSatuan: integer("harga_beli_satuan").notNull(),
    subtotal: integer("subtotal").notNull(),
  },
  (table) => [
    index("idx_purchase_items_purchase").on(table.purchaseId),
    index("idx_purchase_items_product").on(table.productId),
  ]
);

// Kartu stok / mutasi barang
export const stockMovements = sqliteTable(
  "stock_movements",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    jenis: text("jenis", {
      enum: [
        "masuk_pembelian",
        "keluar_penjualan",
        "penyesuaian_opname",
        "retur_pemasok",
        "retur_penjualan",
        "pemakaian_bahan",
      ],
    }).notNull(),
    jumlah: integer("jumlah").notNull(), // Positif jika masuk, negatif jika keluar
    stokSebelum: integer("stok_sebelum").notNull(),
    stokSesudah: integer("stok_sesudah").notNull(),
    hargaSatuan: integer("harga_satuan").default(0),
    referensiId: text("referensi_id"), // Nomor transaksi penjualan / faktur pembelian / opname
    keterangan: text("keterangan"),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_stock_mov_product").on(table.productId),
    index("idx_stock_mov_created").on(table.createdAt),
  ]
);

// Stok Opname
export const stockOpname = sqliteTable("stock_opname", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  tanggal: text("tanggal").notNull(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id),
  status: text("status", { enum: ["draft", "selesai"] }).notNull().default("draft"),
  catatan: text("catatan"),
  createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
});

export const stockOpnameItems = sqliteTable(
  "stock_opname_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    opnameId: integer("opname_id")
      .notNull()
      .references(() => stockOpname.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id),
    stokSistem: integer("stok_sistem").notNull(),
    stokFisik: integer("stok_fisik").notNull(),
    selisih: integer("selisih").notNull(), // stokFisik - stokSistem
    catatan: text("catatan"),
  },
  (table) => [
    index("idx_opname_items_opname").on(table.opnameId),
    index("idx_opname_items_product").on(table.productId),
  ]
);

// ==========================================
// 9. LOG AUDIT AKSI SENSITIF & KEAMANAN
// ==========================================
export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    userId: integer("user_id").references(() => users.id),
    action: text("action").notNull(), // 'VOID_TRANSACTION', 'STOCK_ADJUSTMENT', 'PRICE_CHANGE', dll.
    entity: text("entity").notNull(), // 'transactions', 'products', 'members', 'shifts'
    entityId: text("entity_id").notNull(),
    oldValues: text("old_values"), // JSON format
    newValues: text("new_values"), // JSON format
    description: text("description"),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_audit_logs_user").on(table.userId),
    index("idx_audit_logs_action").on(table.action),
    index("idx_audit_logs_created").on(table.createdAt),
  ]
);

// ==========================================
// 10. PENGATURAN KOPERASI (SYSTEM SETTINGS)
// ==========================================
export const systemSettings = sqliteTable("system_settings", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  key: text("key").notNull().unique(), // e.g. coop_name, coop_address, receipt_footer, allow_negative_stock
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: text("updated_at").default(sql`CURRENT_TIMESTAMP`),
});

// ==========================================
// 11. BUKU KAS KOPERASI (PENGAMBILAN UANG CASH PENJUALAN OLEH PENGELOLA)
// ==========================================
export const cooperativeCashLedger = sqliteTable(
  "cooperative_cash_ledger",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    noBukti: text("no_bukti").notNull().unique(), // Contoh: BKK-20261015-0001
    tanggal: text("tanggal").notNull(),
    jenis: text("jenis", { enum: ["masuk", "keluar"] }).notNull(),
    kategori: text("kategori").notNull(), // 'pengambilan_penjualan', 'setoran_bank', 'kas_masuk_manual', 'operasional', 'lainnya'
    nominal: integer("nominal").notNull(),
    namaPengelola: text("nama_pengelola"), // Nama pengurus/pengelola yang mengambil cash
    keterangan: text("keterangan").notNull(),
    shiftId: integer("shift_id").references(() => shifts.id),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: text("created_at").default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_cash_ledger_no").on(table.noBukti),
    index("idx_cash_ledger_tgl").on(table.tanggal),
    index("idx_cash_ledger_jenis").on(table.jenis),
    index("idx_cash_ledger_shift").on(table.shiftId),
  ]
);

// ==========================================
// DRIZZLE RELATIONS
// ==========================================
export const usersRelations = relations(users, ({ many }) => ({
  shifts: many(shifts),
  transactions: many(transactions),
  auditLogs: many(auditLogs),
}));

export const membersRelations = relations(members, ({ many }) => ({
  transactions: many(transactions),
  receivables: many(receivables),
}));

export const departmentsRelations = relations(departments, ({ many }) => ({
  transactions: many(transactions),
  receivables: many(receivables),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const suppliersRelations = relations(suppliers, ({ many }) => ({
  purchases: many(purchases),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.kategoriId],
    references: [categories.id],
  }),
  priceHistories: many(priceHistory),
  transactionItems: many(transactionItems),
  purchaseItems: many(purchaseItems),
  stockMovements: many(stockMovements),
}));

export const shiftsRelations = relations(shifts, ({ one, many }) => ({
  kasir: one(users, {
    fields: [shifts.kasirId],
    references: [users.id],
  }),
  transactions: many(transactions),
  cashMovements: many(shiftCashMovements),
}));

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  kasir: one(users, {
    fields: [transactions.kasirId],
    references: [users.id],
  }),
  shift: one(shifts, {
    fields: [transactions.shiftId],
    references: [shifts.id],
  }),
  member: one(members, {
    fields: [transactions.memberId],
    references: [members.id],
  }),
  department: one(departments, {
    fields: [transactions.departmentId],
    references: [departments.id],
  }),
  items: many(transactionItems),
  payments: many(transactionPayments),
  receivable: one(receivables, {
    fields: [transactions.id],
    references: [receivables.transactionId],
  }),
}));

export const transactionItemsRelations = relations(transactionItems, ({ one }) => ({
  transaction: one(transactions, {
    fields: [transactionItems.transactionId],
    references: [transactions.id],
  }),
  product: one(products, {
    fields: [transactionItems.productId],
    references: [products.id],
  }),
}));

export const receivablesRelations = relations(receivables, ({ one, many }) => ({
  transaction: one(transactions, {
    fields: [receivables.transactionId],
    references: [transactions.id],
  }),
  member: one(members, {
    fields: [receivables.memberId],
    references: [members.id],
  }),
  department: one(departments, {
    fields: [receivables.departmentId],
    references: [departments.id],
  }),
  payments: many(receivablePayments),
}));

export const purchasesRelations = relations(purchases, ({ one, many }) => ({
  supplier: one(suppliers, {
    fields: [purchases.supplierId],
    references: [suppliers.id],
  }),
  user: one(users, {
    fields: [purchases.userId],
    references: [users.id],
  }),
  items: many(purchaseItems),
}));

export const stockOpnameRelations = relations(stockOpname, ({ one, many }) => ({
  user: one(users, {
    fields: [stockOpname.userId],
    references: [users.id],
  }),
  items: many(stockOpnameItems),
}));

// ==========================================
// TYPE EXPORTS
// ==========================================
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;

export type Member = typeof members.$inferSelect;
export type NewMember = typeof members.$inferInsert;

export type Department = typeof departments.$inferSelect;
export type NewDepartment = typeof departments.$inferInsert;

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;

export type Supplier = typeof suppliers.$inferSelect;
export type NewSupplier = typeof suppliers.$inferInsert;

export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;

export type Shift = typeof shifts.$inferSelect;
export type NewShift = typeof shifts.$inferInsert;

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;

export type TransactionItem = typeof transactionItems.$inferSelect;
export type NewTransactionItem = typeof transactionItems.$inferInsert;

export type Receivable = typeof receivables.$inferSelect;
export type NewReceivable = typeof receivables.$inferInsert;

export type ReceivablePayment = typeof receivablePayments.$inferSelect;
export type NewReceivablePayment = typeof receivablePayments.$inferInsert;

export type Purchase = typeof purchases.$inferSelect;
export type NewPurchase = typeof purchases.$inferInsert;

export type StockMovement = typeof stockMovements.$inferSelect;
export type NewStockMovement = typeof stockMovements.$inferInsert;

export type AuditLog = typeof auditLogs.$inferSelect;
export type NewAuditLog = typeof auditLogs.$inferInsert;

export type SystemSetting = typeof systemSettings.$inferSelect;
export type NewSystemSetting = typeof systemSettings.$inferInsert;

export type CooperativeCashLedger = typeof cooperativeCashLedger.$inferSelect;
export type NewCooperativeCashLedger = typeof cooperativeCashLedger.$inferInsert;

export const cooperativeCashLedgerRelations = relations(cooperativeCashLedger, ({ one }) => ({
  user: one(users, {
    fields: [cooperativeCashLedger.userId],
    references: [users.id],
  }),
  shift: one(shifts, {
    fields: [cooperativeCashLedger.shiftId],
    references: [shifts.id],
  }),
}));
