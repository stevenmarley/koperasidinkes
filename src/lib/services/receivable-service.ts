import { eq, and, sql, desc, like } from "drizzle-orm";
import { db, sqlite } from "../db";
import {
  receivables,
  receivablePayments,
  members,
  departments,
  transactions,
  type Receivable,
} from "../db/schema";
import { logAudit } from "./audit-service";

export interface GetReceivablesParams {
  borrowerType?: "anggota" | "ruang_bidang";
  status?: "belum_lunas" | "lunas" | "void";
  memberId?: number;
  departmentId?: number;
  search?: string;
}

export function generatePaymentNumber(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const dd = String(today.getDate()).padStart(2, "0");
  const datePrefix = `PAY-${yyyy}${mm}${dd}-`;

  const lastPay = db
    .select({ noPelunasan: receivablePayments.noPelunasan })
    .from(receivablePayments)
    .where(like(receivablePayments.noPelunasan, `${datePrefix}%`))
    .orderBy(desc(receivablePayments.id))
    .limit(1)
    .get();

  let nextSequence = 1;
  if (lastPay?.noPelunasan) {
    const parts = lastPay.noPelunasan.split("-");
    const lastNum = parseInt(parts[parts.length - 1], 10);
    if (!isNaN(lastNum)) {
      nextSequence = lastNum + 1;
    }
  }

  return `${datePrefix}${String(nextSequence).padStart(4, "0")}`;
}

export function getReceivables(params: GetReceivablesParams = {}) {
  const conditions = [];

  if (params.borrowerType) {
    conditions.push(eq(receivables.borrowerType, params.borrowerType));
  }
  if (params.status) {
    conditions.push(eq(receivables.status, params.status));
  }
  if (params.memberId) {
    conditions.push(eq(receivables.memberId, params.memberId));
  }
  if (params.departmentId) {
    conditions.push(eq(receivables.departmentId, params.departmentId));
  }

  const query = db
    .select({
      id: receivables.id,
      transactionId: receivables.transactionId,
      noTransaksi: transactions.noTransaksi,
      waktuTransaksi: transactions.waktu,
      borrowerType: receivables.borrowerType,
      memberId: receivables.memberId,
      memberNip: members.nip,
      memberNama: members.nama,
      memberUnit: members.unitKerja,
      departmentId: receivables.departmentId,
      departmentNama: departments.namaRuang,
      departmentPj: departments.penanggungJawab,
      totalPiutang: receivables.totalPiutang,
      totalTerbayar: receivables.totalTerbayar,
      sisaPiutang: receivables.sisaPiutang,
      status: receivables.status,
      jatuhTempo: receivables.jatuhTempo,
      createdAt: receivables.createdAt,
    })
    .from(receivables)
    .innerJoin(transactions, eq(receivables.transactionId, transactions.id))
    .leftJoin(members, eq(receivables.memberId, members.id))
    .leftJoin(departments, eq(receivables.departmentId, departments.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(receivables.id));

  return query.all();
}

export function payReceivable({
  receivableId,
  nominalBayar,
  metodeBayar,
  referensiTransfer,
  kasirId,
  catatan,
}: {
  receivableId: number;
  nominalBayar: number;
  metodeBayar: "tunai" | "transfer";
  referensiTransfer?: string;
  kasirId: number;
  catatan?: string;
}) {
  const [rec] = db.select().from(receivables).where(eq(receivables.id, receivableId)).limit(1).all();
  if (!rec) throw new Error("Data kasbon/piutang tidak ditemukan");
  if (rec.status !== "belum_lunas") {
    throw new Error(`Kasbon ini tidak dapat dibayar karena statusnya: ${rec.status}`);
  }
  if (nominalBayar <= 0) {
    throw new Error("Nominal pembayaran harus lebih besar dari 0");
  }
  if (nominalBayar > rec.sisaPiutang) {
    throw new Error(
      `Nominal pembayaran (Rp ${nominalBayar.toLocaleString("id-ID")}) melebihi sisa piutang (Rp ${rec.sisaPiutang.toLocaleString("id-ID")})`
    );
  }

  const noPelunasan = generatePaymentNumber();
  const now = new Date().toISOString();
  const newTotalTerbayar = rec.totalTerbayar + nominalBayar;
  const newSisaPiutang = rec.sisaPiutang - nominalBayar;
  const newStatus = newSisaPiutang === 0 ? "lunas" : "belum_lunas";

  const executePayment = sqlite.transaction(() => {
    // 1. Simpan riwayat pembayaran pelunasan
    const payment = db
      .insert(receivablePayments)
      .values({
        receivableId,
        noPelunasan,
        tanggal: now,
        nominalBayar,
        metodeBayar,
        referensiTransfer: referensiTransfer || null,
        kasirId,
        catatan: catatan || null,
      })
      .returning()
      .get();

    // 2. Perbarui sisa piutang
    db.update(receivables)
      .set({
        totalTerbayar: newTotalTerbayar,
        sisaPiutang: newSisaPiutang,
        status: newStatus,
        updatedAt: now,
      })
      .where(eq(receivables.id, receivableId))
      .run();

    return payment;
  });

  const createdPayment = executePayment();

  logAudit({
    userId: kasirId,
    action: "PAY_RECEIVABLE",
    entity: "receivable_payments",
    entityId: createdPayment.id,
    newValues: {
      noPelunasan,
      nominalBayar,
      metodeBayar,
      sisaPiutangBaru: newSisaPiutang,
      statusBaru: newStatus,
    },
    description: `Pelunasan kasbon ${noPelunasan} sebesar Rp ${nominalBayar.toLocaleString("id-ID")} (Sisa: Rp ${newSisaPiutang.toLocaleString("id-ID")})`,
  });

  return {
    payment: createdPayment,
    noPelunasan,
    sisaPiutang: newSisaPiutang,
    status: newStatus,
  };
}

export function getReceivablePayments(receivableId: number) {
  return db
    .select()
    .from(receivablePayments)
    .where(eq(receivablePayments.receivableId, receivableId))
    .orderBy(desc(receivablePayments.id))
    .all();
}
