import { eq, and, sql, desc, like } from "drizzle-orm";
import { db } from "../db";
import {
  cooperativeCashLedger,
  shiftCashMovements,
  shifts,
  transactions,
  transactionPayments,
  receivablePayments,
  users,
  type CooperativeCashLedger,
} from "../db/schema";
import { logAudit } from "./audit-service";

export interface CashLedgerItem {
  id: number;
  noBukti: string;
  tanggal: string;
  jenis: "masuk" | "keluar";
  kategori: string;
  nominal: number;
  namaPengelola: string | null;
  keterangan: string;
  shiftId: number | null;
  userId: number;
  petugasNama: string;
  createdAt: string | null;
}

export interface CashLedgerSummary {
  totalKasMasukPenjualan: number;
  totalKasMasukKasbon: number;
  totalKasMasukManual: number;
  totalKasMasuk: number;
  totalPengambilanPengelola: number;
  saldoKasKoperasi: number;
  pengambilanHariIni: number;
  penjualanTunaiHariIni: number;
}

// Generate nomor bukti transaksi kas: BKK-20261015-0001
export function generateCashLedgerNumber(prefix = "BKK"): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const datePrefix = `${prefix}-${yyyy}${mm}${dd}-`;

  const lastEntry = db
    .select({ noBukti: cooperativeCashLedger.noBukti })
    .from(cooperativeCashLedger)
    .where(like(cooperativeCashLedger.noBukti, `${datePrefix}%`))
    .orderBy(desc(cooperativeCashLedger.id))
    .limit(1)
    .get();

  let nextSequence = 1;
  if (lastEntry?.noBukti) {
    const parts = lastEntry.noBukti.split("-");
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${datePrefix}${String(nextSequence).padStart(4, "0")}`;
}

// Catat penarikan / pengambilan uang cash hasil penjualan oleh pengelola
export function recordCashWithdrawal({
  nominal,
  namaPengelola,
  keterangan,
  shiftId,
  userId,
}: {
  nominal: number;
  namaPengelola: string;
  keterangan: string;
  shiftId?: number;
  userId: number;
}): CooperativeCashLedger {
  if (nominal <= 0) {
    throw new Error("Nominal pengambilan kas harus lebih dari Rp 0");
  }
  if (!namaPengelola.trim()) {
    throw new Error("Nama pengelola/penerima uang wajib diisi");
  }
  if (!keterangan.trim()) {
    throw new Error("Keterangan/keperluan pengambilan kas wajib diisi");
  }

  const noBukti = generateCashLedgerNumber("BKK");
  const now = new Date().toISOString();

  // Simpan ke buku kas koperasi
  const result = db
    .insert(cooperativeCashLedger)
    .values({
      noBukti,
      tanggal: now,
      jenis: "keluar",
      kategori: "pengambilan_penjualan",
      nominal,
      namaPengelola: namaPengelola.trim(),
      keterangan: keterangan.trim(),
      shiftId: shiftId || null,
      userId,
    })
    .returning()
    .get();

  // Jika dihubungkan dengan shift kasir yang aktif, kurangi kas fisik shift
  if (shiftId) {
    const activeShift = db
      .select()
      .from(shifts)
      .where(and(eq(shifts.id, shiftId), eq(shifts.status, "buka")))
      .get();

    if (activeShift) {
      db.insert(shiftCashMovements)
        .values({
          shiftId,
          jenis: "keluar",
          nominal,
          keterangan: `Pengambilan kas oleh ${namaPengelola.trim()}: ${keterangan.trim()}`,
          userId,
        })
        .run();
    }
  }

  logAudit({
    userId,
    action: "CASH_WITHDRAWAL",
    entity: "cooperative_cash_ledger",
    entityId: result.id,
    newValues: {
      noBukti,
      nominal,
      namaPengelola: namaPengelola.trim(),
      keterangan: keterangan.trim(),
      shiftId,
    },
    description: `Pengambilan kas hasil penjualan oleh ${namaPengelola.trim()} sebesar Rp ${nominal.toLocaleString("id-ID")}`,
  });

  return result;
}

// Catat kas masuk manual
export function recordManualCashIn({
  nominal,
  sumber,
  keterangan,
  shiftId,
  userId,
}: {
  nominal: number;
  sumber: string;
  keterangan: string;
  shiftId?: number;
  userId: number;
}): CooperativeCashLedger {
  if (nominal <= 0) {
    throw new Error("Nominal kas masuk harus lebih dari Rp 0");
  }

  const noBukti = generateCashLedgerNumber("BKM");
  const now = new Date().toISOString();

  const result = db
    .insert(cooperativeCashLedger)
    .values({
      noBukti,
      tanggal: now,
      jenis: "masuk",
      kategori: "kas_masuk_manual",
      nominal,
      namaPengelola: sumber.trim(),
      keterangan: keterangan.trim(),
      shiftId: shiftId || null,
      userId,
    })
    .returning()
    .get();

  if (shiftId) {
    const activeShift = db
      .select()
      .from(shifts)
      .where(and(eq(shifts.id, shiftId), eq(shifts.status, "buka")))
      .get();

    if (activeShift) {
      db.insert(shiftCashMovements)
        .values({
          shiftId,
          jenis: "masuk",
          nominal,
          keterangan: `Kas masuk manual: ${keterangan.trim()}`,
          userId,
        })
        .run();
    }
  }

  logAudit({
    userId,
    action: "CASH_IN",
    entity: "cooperative_cash_ledger",
    entityId: result.id,
    newValues: {
      noBukti,
      nominal,
      sumber: sumber.trim(),
      keterangan: keterangan.trim(),
      shiftId,
    },
    description: `Kas masuk manual dari ${sumber.trim()} sebesar Rp ${nominal.toLocaleString("id-ID")}`,
  });

  return result;
}

// Rekapitulasi ringkasan kas koperasi
export function getCashLedgerSummary(): CashLedgerSummary {
  // 1. Total penjualan tunai
  const cashSales = db
    .select({
      total: sql<number>`COALESCE(SUM(${transactionPayments.nominal}), 0)`,
    })
    .from(transactionPayments)
    .innerJoin(transactions, eq(transactionPayments.transactionId, transactions.id))
    .where(
      and(
        eq(transactions.status, "selesai"),
        eq(transactionPayments.metodeBayar, "tunai")
      )
    )
    .get();

  // 2. Total pelunasan kasbon tunai
  const cashReceivablePayments = db
    .select({
      total: sql<number>`COALESCE(SUM(${receivablePayments.nominalBayar}), 0)`,
    })
    .from(receivablePayments)
    .where(eq(receivablePayments.metodeBayar, "tunai"))
    .get();

  // 3. Total kas masuk manual dari ledger
  const manualCashIn = db
    .select({
      total: sql<number>`COALESCE(SUM(${cooperativeCashLedger.nominal}), 0)`,
    })
    .from(cooperativeCashLedger)
    .where(eq(cooperativeCashLedger.jenis, "masuk"))
    .get();

  const totalKasMasukPenjualan = cashSales?.total || 0;
  const totalKasMasukKasbon = cashReceivablePayments?.total || 0;
  const totalKasMasukManual = manualCashIn?.total || 0;
  const totalKasMasuk = totalKasMasukPenjualan + totalKasMasukKasbon + totalKasMasukManual;

  // 4. Total kas keluar (pengambilan oleh pengelola)
  const cashOut = db
    .select({
      total: sql<number>`COALESCE(SUM(${cooperativeCashLedger.nominal}), 0)`,
    })
    .from(cooperativeCashLedger)
    .where(eq(cooperativeCashLedger.jenis, "keluar"))
    .get();

  const totalPengambilanPengelola = cashOut?.total || 0;
  const saldoKasKoperasi = Math.max(0, totalKasMasuk - totalPengambilanPengelola);

  // 5. Statistik Hari Ini
  const todayStr = new Date().toISOString().slice(0, 10);
  const cashOutToday = db
    .select({
      total: sql<number>`COALESCE(SUM(${cooperativeCashLedger.nominal}), 0)`,
    })
    .from(cooperativeCashLedger)
    .where(
      and(
        eq(cooperativeCashLedger.jenis, "keluar"),
        like(cooperativeCashLedger.tanggal, `${todayStr}%`)
      )
    )
    .get();

  const cashSalesToday = db
    .select({
      total: sql<number>`COALESCE(SUM(${transactionPayments.nominal}), 0)`,
    })
    .from(transactionPayments)
    .innerJoin(transactions, eq(transactionPayments.transactionId, transactions.id))
    .where(
      and(
        eq(transactions.status, "selesai"),
        eq(transactionPayments.metodeBayar, "tunai"),
        like(transactions.waktu, `${todayStr}%`)
      )
    )
    .get();

  return {
    totalKasMasukPenjualan,
    totalKasMasukKasbon,
    totalKasMasukManual,
    totalKasMasuk,
    totalPengambilanPengelola,
    saldoKasKoperasi,
    pengambilanHariIni: cashOutToday?.total || 0,
    penjualanTunaiHariIni: cashSalesToday?.total || 0,
  };
}

// Daftar riwayat mutasi buku kas
export function getCashLedgerList(): CashLedgerItem[] {
  const records = db
    .select({
      id: cooperativeCashLedger.id,
      noBukti: cooperativeCashLedger.noBukti,
      tanggal: cooperativeCashLedger.tanggal,
      jenis: cooperativeCashLedger.jenis,
      kategori: cooperativeCashLedger.kategori,
      nominal: cooperativeCashLedger.nominal,
      namaPengelola: cooperativeCashLedger.namaPengelola,
      keterangan: cooperativeCashLedger.keterangan,
      shiftId: cooperativeCashLedger.shiftId,
      userId: cooperativeCashLedger.userId,
      petugasNama: users.nama,
      createdAt: cooperativeCashLedger.createdAt,
    })
    .from(cooperativeCashLedger)
    .innerJoin(users, eq(cooperativeCashLedger.userId, users.id))
    .orderBy(desc(cooperativeCashLedger.tanggal), desc(cooperativeCashLedger.id))
    .all();

  return records as CashLedgerItem[];
}
