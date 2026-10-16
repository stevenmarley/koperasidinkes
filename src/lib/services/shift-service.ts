import { eq, and, sql, desc } from "drizzle-orm";
import { db } from "../db";
import {
  shifts,
  shiftCashMovements,
  transactions,
  transactionPayments,
  type Shift,
} from "../db/schema";
import { logAudit } from "./audit-service";

// Mendapatkan shift kasir yang sedang aktif
export function getActiveShift(kasirId?: number): Shift | null {
  const query = db
    .select()
    .from(shifts)
    .where(
      kasirId
        ? and(eq(shifts.kasirId, kasirId), eq(shifts.status, "buka"))
        : eq(shifts.status, "buka")
    )
    .orderBy(desc(shifts.id))
    .limit(1)
    .all();

  return query[0] || null;
}

// Buka shift kasir baru
export function openShift({
  kasirId,
  modalAwal,
  catatan,
}: {
  kasirId: number;
  modalAwal: number;
  catatan?: string;
}): Shift {
  const existingShift = getActiveShift(kasirId);
  if (existingShift) {
    throw new Error("Kasir masih memiliki shift yang sedang aktif (belum ditutup)");
  }

  const now = new Date().toISOString();
  const result = db
    .insert(shifts)
    .values({
      kasirId,
      waktuBuka: now,
      modalAwal,
      totalKasSistem: modalAwal,
      status: "buka",
      catatan: catatan || null,
    })
    .returning()
    .get();

  logAudit({
    userId: kasirId,
    action: "OPEN_SHIFT",
    entity: "shifts",
    entityId: result.id,
    newValues: { modalAwal, waktuBuka: now },
    description: `Membuka shift kasir dengan modal awal Rp ${modalAwal.toLocaleString("id-ID")}`,
  });

  return result;
}

// Hitung total kas sistem untuk shift tertentu
export function calculateShiftCashExpected(shiftId: number): {
  modalAwal: number;
  totalTunaiPenjualan: number;
  totalKasMasuk: number;
  totalKasKeluar: number;
  totalKasSistem: number;
} {
  const [shift] = db.select().from(shifts).where(eq(shifts.id, shiftId)).limit(1).all();
  if (!shift) throw new Error("Shift tidak ditemukan");

  // Hitung total uang tunai masuk dari penjualan shift ini
  const cashPayments = db
    .select({
      total: sql<number>`COALESCE(SUM(${transactionPayments.nominal}), 0)`,
    })
    .from(transactionPayments)
    .innerJoin(transactions, eq(transactionPayments.transactionId, transactions.id))
    .where(
      and(
        eq(transactions.shiftId, shiftId),
        eq(transactions.status, "selesai"),
        eq(transactionPayments.metodeBayar, "tunai")
      )
    )
    .get();

  const totalTunaiPenjualan = cashPayments?.total || 0;

  // Hitung kas masuk & kas keluar operasional shift ini
  const cashMovements = db
    .select({
      jenis: shiftCashMovements.jenis,
      total: sql<number>`COALESCE(SUM(${shiftCashMovements.nominal}), 0)`,
    })
    .from(shiftCashMovements)
    .where(eq(shiftCashMovements.shiftId, shiftId))
    .groupBy(shiftCashMovements.jenis)
    .all();

  const totalKasMasuk = cashMovements.find((m) => m.jenis === "masuk")?.total || 0;
  const totalKasKeluar = cashMovements.find((m) => m.jenis === "keluar")?.total || 0;

  const totalKasSistem = shift.modalAwal + totalTunaiPenjualan + totalKasMasuk - totalKasKeluar;

  return {
    modalAwal: shift.modalAwal,
    totalTunaiPenjualan,
    totalKasMasuk,
    totalKasKeluar,
    totalKasSistem,
  };
}

// Tutup shift kasir dan rekonsiliasi kas
export function closeShift({
  shiftId,
  totalKasFisik,
  catatan,
  userId,
}: {
  shiftId: number;
  totalKasFisik: number;
  catatan?: string;
  userId: number;
}): Shift {
  const [shift] = db.select().from(shifts).where(eq(shifts.id, shiftId)).limit(1).all();
  if (!shift) throw new Error("Shift tidak ditemukan");
  if (shift.status === "tutup") throw new Error("Shift ini sudah pernah ditutup");

  const calc = calculateShiftCashExpected(shiftId);
  const selisihKas = totalKasFisik - calc.totalKasSistem;
  const now = new Date().toISOString();

  const updated = db
    .update(shifts)
    .set({
      waktuTutup: now,
      totalKasSistem: calc.totalKasSistem,
      totalKasFisik,
      selisihKas,
      status: "tutup",
      catatan: catatan || shift.catatan,
    })
    .where(eq(shifts.id, shiftId))
    .returning()
    .get();

  logAudit({
    userId,
    action: "CLOSE_SHIFT",
    entity: "shifts",
    entityId: shiftId,
    newValues: {
      waktuTutup: now,
      totalKasSistem: calc.totalKasSistem,
      totalKasFisik,
      selisihKas,
    },
    description: `Menutup shift kasir. Sistem: Rp ${calc.totalKasSistem.toLocaleString("id-ID")}, Fisik: Rp ${totalKasFisik.toLocaleString("id-ID")}, Selisih: Rp ${selisihKas.toLocaleString("id-ID")}`,
  });

  return updated;
}

// Catat kas masuk/keluar di luar transaksi penjualan (contoh: biaya transport, setoran, dll.)
export function addShiftCashMovement({
  shiftId,
  jenis,
  nominal,
  keterangan,
  userId,
}: {
  shiftId: number;
  jenis: "masuk" | "keluar";
  nominal: number;
  keterangan: string;
  userId: number;
}) {
  const [shift] = db.select().from(shifts).where(eq(shifts.id, shiftId)).limit(1).all();
  if (!shift || shift.status !== "buka") {
    throw new Error("Shift harus dalam status aktif untuk mencatat mutasi kas");
  }

  const result = db
    .insert(shiftCashMovements)
    .values({
      shiftId,
      jenis,
      nominal,
      keterangan,
      userId,
    })
    .returning()
    .get();

  logAudit({
    userId,
    action: jenis === "masuk" ? "CASH_IN" : "CASH_OUT",
    entity: "shift_cash_movements",
    entityId: result.id,
    newValues: { shiftId, jenis, nominal, keterangan },
    description: `Kas ${jenis === "masuk" ? "masuk" : "keluar"} shift: Rp ${nominal.toLocaleString("id-ID")} (${keterangan})`,
  });

  return result;
}
