import { eq, and, sql, desc, like } from "drizzle-orm";
import { db, sqlite } from "../db";
import {
  transactions,
  transactionItems,
  transactionPayments,
  products,
  stockMovements,
  receivables,
  shifts,
  members,
  departments,
  systemSettings,
  type Transaction,
  type TransactionItem,
} from "../db/schema";
import { logAudit } from "./audit-service";
import { getActiveShift } from "./shift-service";

export interface CartItemInput {
  productId: number;
  jumlah: number;
  diskon?: number;
  catatan?: string;
}

export interface PaymentInput {
  metodeBayar: "tunai" | "transfer" | "kasbon" | "split";
  nominalTunai?: number;
  uangDiterima?: number; // Uang fisik dari pembeli
  nominalTransfer?: number;
  referensiTransfer?: string;
  nominalKasbon?: number;
}

export interface CheckoutInput {
  kasirId: number;
  shiftId?: number;
  customerType: "umum" | "anggota" | "ruang_bidang";
  memberId?: number;
  departmentId?: number;
  namaPelanggan?: string;
  diskonTransaksi?: number;
  items: CartItemInput[];
  payment: PaymentInput;
  waktuTransaksi?: string;
}

// Generate nomor transaksi berurutan: TRX-YYYYMMDD-XXXX
export function generateTransactionNumber(customDate?: Date | string): string {
  const today = customDate ? new Date(customDate) : new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const datePrefix = `TRX-${yyyy}${mm}${dd}-`;

  const lastTrx = db
    .select({ noTransaksi: transactions.noTransaksi })
    .from(transactions)
    .where(like(transactions.noTransaksi, `${datePrefix}%`))
    .orderBy(desc(transactions.id))
    .limit(1)
    .get();

  let nextSequence = 1;
  if (lastTrx?.noTransaksi) {
    const parts = lastTrx.noTransaksi.split("-");
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${datePrefix}${String(nextSequence).padStart(4, "0")}`;
}

// Periksa sisa limit kasbon anggota atau ruang/bidang
export function checkBorrowerCreditLimit(
  borrowerType: "anggota" | "ruang_bidang",
  id: number
): { name: string; limit: number; totalUnpaid: number; remainingCredit: number } {
  if (borrowerType === "anggota") {
    const [member] = db.select().from(members).where(eq(members.id, id)).limit(1).all();
    if (!member) throw new Error("Anggota tidak ditemukan");
    if (member.isActive !== 1) throw new Error("Status anggota dinonaktifkan");

    const unpaidResult = db
      .select({
        total: sql<number>`COALESCE(SUM(${receivables.sisaPiutang}), 0)`,
      })
      .from(receivables)
      .where(
        and(
          eq(receivables.borrowerType, "anggota"),
          eq(receivables.memberId, id),
          eq(receivables.status, "belum_lunas")
        )
      )
      .get();

    const totalUnpaid = unpaidResult?.total || 0;
    return {
      name: member.nama,
      limit: member.limitKasbon,
      totalUnpaid,
      remainingCredit: member.limitKasbon - totalUnpaid,
    };
  } else {
    const [dept] = db.select().from(departments).where(eq(departments.id, id)).limit(1).all();
    if (!dept) throw new Error("Ruang/Bidang tidak ditemukan");
    if (dept.isActive !== 1) throw new Error("Status ruang/bidang dinonaktifkan");

    const unpaidResult = db
      .select({
        total: sql<number>`COALESCE(SUM(${receivables.sisaPiutang}), 0)`,
      })
      .from(receivables)
      .where(
        and(
          eq(receivables.borrowerType, "ruang_bidang"),
          eq(receivables.departmentId, id),
          eq(receivables.status, "belum_lunas")
        )
      )
      .get();

    const totalUnpaid = unpaidResult?.total || 0;
    return {
      name: dept.namaRuang,
      limit: dept.limitKasbon,
      totalUnpaid,
      remainingCredit: dept.limitKasbon - totalUnpaid,
    };
  }
}

// Proses Transaksi POS
export function createTransaction(input: CheckoutInput) {
  if (!input.items || input.items.length === 0) {
    throw new Error("Keranjang belanja tidak boleh kosong");
  }

  // 1. Verifikasi Shift Aktif Kasir
  let activeShiftId = input.shiftId;
  if (!activeShiftId) {
    const activeShift = getActiveShift(input.kasirId);
    if (!activeShift) {
      throw new Error("Kasir belum membuka shift. Silakan buka shift terlebih dahulu.");
    }
    activeShiftId = activeShift.id;
  }

  // 2. Ambil Setting Sistem (cek allow_negative_stock)
  const [negStockSetting] = db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, "allow_negative_stock"))
    .limit(1)
    .all();
  const allowNegativeStock = negStockSetting?.value === "true";

  // 3. Validasi Produk & Hitung Subtotal
  const verifiedItems: Array<{
    product: typeof products.$inferSelect;
    jumlah: number;
    diskon: number;
    subtotal: number;
    catatan?: string;
  }> = [];

  let subtotalAll = 0;

  for (const itemInput of input.items) {
    const [product] = db
      .select()
      .from(products)
      .where(eq(products.id, itemInput.productId))
      .limit(1)
      .all();

    if (!product) {
      throw new Error(`Produk ID ${itemInput.productId} tidak ditemukan`);
    }
    if (product.isActive !== 1) {
      throw new Error(`Produk "${product.nama}" sedang dinonaktifkan`);
    }

    // Periksa stok jika jenis barang
    if (product.jenis === "barang") {
      if (product.stok < itemInput.jumlah && !allowNegativeStock) {
        throw new Error(
          `Stok "${product.nama}" tidak mencukupi (Tersedia: ${product.stok}, Diminta: ${itemInput.jumlah})`
        );
      }
    }

    const diskonItem = itemInput.diskon || 0;
    const itemSubtotal = product.hargaJual * itemInput.jumlah - diskonItem;
    subtotalAll += itemSubtotal;

    verifiedItems.push({
      product,
      jumlah: itemInput.jumlah,
      diskon: diskonItem,
      subtotal: Math.max(0, itemSubtotal),
      catatan: itemInput.catatan,
    });
  }

  const diskonTransaksi = input.diskonTransaksi || 0;
  const totalAkhir = Math.max(0, subtotalAll - diskonTransaksi);

  // 4. Validasi Pembayaran
  const p = input.payment;
  let totalNominalBayar = 0;
  let nominalTunai = 0;
  let nominalTransfer = 0;
  let nominalKasbon = 0;

  if (p.metodeBayar === "tunai") {
    nominalTunai = totalAkhir;
    totalNominalBayar = totalAkhir;
  } else if (p.metodeBayar === "transfer") {
    nominalTransfer = totalAkhir;
    totalNominalBayar = totalAkhir;
  } else if (p.metodeBayar === "kasbon") {
    nominalKasbon = totalAkhir;
    totalNominalBayar = totalAkhir;
  } else if (p.metodeBayar === "split") {
    nominalTunai = p.nominalTunai || 0;
    nominalTransfer = p.nominalTransfer || 0;
    nominalKasbon = p.nominalKasbon || 0;
    totalNominalBayar = nominalTunai + nominalTransfer + nominalKasbon;
    if (totalNominalBayar !== totalAkhir) {
      throw new Error(
        `Total rincian split payment (Rp ${totalNominalBayar.toLocaleString("id-ID")}) tidak sama dengan total tagihan (Rp ${totalAkhir.toLocaleString("id-ID")})`
      );
    }
  }

  // Validasi uang kasbon (pembeli umum tidak boleh kasbon, anggota/ruang wajib dipilih)
  if (nominalKasbon > 0) {
    if (input.customerType === "umum") {
      throw new Error("Pembeli umum tidak diperkenankan menggunakan kasbon/piutang (hanya tunai/transfer)");
    }

    if (input.customerType === "anggota") {
      if (!input.memberId) throw new Error("Data anggota harus dipilih untuk transaksi kasbon");
    } else if (input.customerType === "ruang_bidang") {
      if (!input.departmentId) throw new Error("Data ruang/bidang harus dipilih untuk transaksi kasbon");
    }
  }

  const uangDiterima = p.uangDiterima || nominalTunai;
  const kembalian = nominalTunai > 0 ? Math.max(0, uangDiterima - nominalTunai) : 0;
  const now = input.waktuTransaksi
    ? new Date(input.waktuTransaksi).toISOString()
    : new Date().toISOString();
  const noTransaksi = generateTransactionNumber(now);

  // 5. Eksekusi Atomic SQLite Transaction
  const executeCheckout = sqlite.transaction(() => {
    // 5.1 Simpan Transaksi Header
    const trx = db
      .insert(transactions)
      .values({
        noTransaksi,
        waktu: now,
        shiftId: activeShiftId,
        kasirId: input.kasirId,
        customerType: input.customerType,
        memberId: input.customerType === "anggota" ? input.memberId : null,
        departmentId: input.customerType === "ruang_bidang" ? input.departmentId : null,
        namaPelanggan: input.namaPelanggan || null,
        subtotal: subtotalAll,
        diskonNominal: diskonTransaksi,
        totalAkhir,
        metodeBayar: p.metodeBayar,
        status: "selesai",
      })
      .returning()
      .get();

    // 5.2 Simpan Items & Update Stok Barang
    for (const item of verifiedItems) {
      db.insert(transactionItems)
        .values({
          transactionId: trx.id,
          productId: item.product.id,
          namaProduk: item.product.nama,
          jenis: item.product.jenis,
          hargaBeliSatuan: item.product.hargaBeli,
          hargaJualSatuan: item.product.hargaJual,
          jumlah: item.jumlah,
          diskon: item.diskon,
          subtotal: item.subtotal,
          catatan: item.catatan || null,
        })
        .run();

      // Kurangi stok jika produk fisik ATK (jenis = 'barang')
      if (item.product.jenis === "barang") {
        const stokSebelum = item.product.stok;
        const stokSesudah = stokSebelum - item.jumlah;

        db.update(products)
          .set({ stok: stokSesudah, updatedAt: now })
          .where(eq(products.id, item.product.id))
          .run();

        db.insert(stockMovements)
          .values({
            productId: item.product.id,
            jenis: "keluar_penjualan",
            jumlah: -item.jumlah,
            stokSebelum,
            stokSesudah,
            hargaSatuan: item.product.hargaBeli,
            referensiId: noTransaksi,
            keterangan: `Penjualan kasir (${noTransaksi})`,
            userId: input.kasirId,
          })
          .run();
      }
    }

    // 5.3 Simpan Rincian Pembayaran
    if (nominalTunai > 0) {
      db.insert(transactionPayments)
        .values({
          transactionId: trx.id,
          metodeBayar: "tunai",
          nominal: nominalTunai,
          uangDiterima,
          kembalian,
        })
        .run();
    }

    if (nominalTransfer > 0) {
      db.insert(transactionPayments)
        .values({
          transactionId: trx.id,
          metodeBayar: "transfer",
          nominal: nominalTransfer,
          referensiTransfer: p.referensiTransfer || null,
        })
        .run();
    }

    if (nominalKasbon > 0) {
      db.insert(transactionPayments)
        .values({
          transactionId: trx.id,
          metodeBayar: "kasbon",
          nominal: nominalKasbon,
        })
        .run();

      // Buat data piutang/kasbon
      db.insert(receivables)
        .values({
          transactionId: trx.id,
          borrowerType: input.customerType as "anggota" | "ruang_bidang",
          memberId: input.customerType === "anggota" ? input.memberId : null,
          departmentId: input.customerType === "ruang_bidang" ? input.departmentId : null,
          totalPiutang: nominalKasbon,
          totalTerbayar: 0,
          sisaPiutang: nominalKasbon,
          status: "belum_lunas",
        })
        .run();
    }

    return trx;
  });

  const createdTrx = executeCheckout();

  logAudit({
    userId: input.kasirId,
    action: "CREATE_TRANSACTION",
    entity: "transactions",
    entityId: createdTrx.id,
    newValues: {
      noTransaksi,
      totalAkhir,
      metodeBayar: p.metodeBayar,
      itemsCount: verifiedItems.length,
    },
    description: `Transaksi ${noTransaksi} berhasil (Total: Rp ${totalAkhir.toLocaleString("id-ID")})`,
  });

  return {
    transaction: createdTrx,
    noTransaksi,
    totalAkhir,
    kembalian,
  };
}

// Void transaksi penjualan dengan pengembalian stok barang
export function voidTransaction({
  transactionId,
  userId,
  alasanVoid,
}: {
  transactionId: number;
  userId: number;
  alasanVoid: string;
}) {
  const [trx] = db.select().from(transactions).where(eq(transactions.id, transactionId)).limit(1).all();
  if (!trx) throw new Error("Transaksi tidak ditemukan");
  if (trx.status === "void") throw new Error("Transaksi ini sudah pernah dibatalkan (void)");

  const items = db
    .select()
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, transactionId))
    .all();

  const now = new Date().toISOString();

  const executeVoid = sqlite.transaction(() => {
    // 1. Update status transaksi menjadi void
    db.update(transactions)
      .set({
        status: "void",
        alasanVoid,
        voidByUserId: userId,
        voidAt: now,
      })
      .where(eq(transactions.id, transactionId))
      .run();

    // 2. Kembalikan stok fisik untuk item barang
    for (const item of items) {
      if (item.jenis === "barang") {
        const [prod] = db.select().from(products).where(eq(products.id, item.productId)).limit(1).all();
        if (prod) {
          const stokSebelum = prod.stok;
          const stokSesudah = stokSebelum + item.jumlah;

          db.update(products)
            .set({ stok: stokSesudah, updatedAt: now })
            .where(eq(products.id, item.productId))
            .run();

          db.insert(stockMovements)
            .values({
              productId: item.productId,
              jenis: "retur_penjualan",
              jumlah: item.jumlah,
              stokSebelum,
              stokSesudah,
              hargaSatuan: item.hargaBeliSatuan,
              referensiId: trx.noTransaksi,
              keterangan: `Void transaksi ${trx.noTransaksi}: ${alasanVoid}`,
              userId,
            })
            .run();
        }
      }
    }

    // 3. Batalkan piutang jika ada transaksi kasbon terkait
    db.update(receivables)
      .set({ status: "void", updatedAt: now })
      .where(eq(receivables.transactionId, transactionId))
      .run();
  });

  executeVoid();

  logAudit({
    userId,
    action: "VOID_TRANSACTION",
    entity: "transactions",
    entityId: transactionId,
    newValues: { status: "void", alasanVoid, voidAt: now },
    description: `Membatalkan (Void) transaksi ${trx.noTransaksi}: ${alasanVoid}`,
  });

  return { success: true };
}
