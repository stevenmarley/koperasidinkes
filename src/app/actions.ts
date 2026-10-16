"use server";

import { revalidatePath } from "next/cache";
import {
  authenticateUser,
  createSession,
  getCurrentUser,
  logout,
  getActiveShift,
  openShift,
  closeShift,
  addShiftCashMovement,
  getProducts,
  getProductById,
  getProductByBarcode,
  createProduct,
  updateProduct,
  adjustStock,
  bulkImportProducts,
  type BulkImportProductInput,
  getAllCategories,
  createTransaction,
  voidTransaction,
  checkBorrowerCreditLimit,
  getReceivables,
  payReceivable,
  getDashboardSummary,
  logAudit,
  recordCashWithdrawal,
  recordManualCashIn,
  getCashLedgerSummary,
  getCashLedgerList,
  type CheckoutInput,
  type CashLedgerItem,
  type CashLedgerSummary,
} from "../lib/services";
import { db } from "../lib/db";
import {
  users,
  products,
  members,
  departments,
  systemSettings,
  transactions,
  transactionItems,
  transactionPayments,
  shifts,
  shiftCashMovements,
  receivables,
  type NewProduct,
} from "../lib/db/schema";
import { eq, desc, and } from "drizzle-orm";

// ==========================================
// AUTH ACTIONS
// ==========================================
export async function loginAction(formData: FormData) {
  const username = formData.get("username") as string;
  const password = formData.get("password") as string;

  if (!username || !password) {
    return { success: false, error: "Username dan kata sandi wajib diisi" };
  }

  const result = await authenticateUser(username, password);
  if (!result.success || !result.user) {
    return { success: false, error: result.error || "Gagal masuk" };
  }

  await createSession(result.user);
  return { success: true, user: { id: result.user.id, nama: result.user.nama, role: result.user.role } };
}

export async function logoutAction() {
  await logout();
  return { success: true };
}

export async function getSessionUserAction() {
  return await getCurrentUser();
}

// ==========================================
// POS INITIAL DATA ACTION
// ==========================================
export async function getPosInitialDataAction() {
  const user = await getCurrentUser();
  const productsList = getProducts({ onlyActive: true });
  const categoriesList = getAllCategories();
  const membersList = db.select().from(members).where(eq(members.isActive, 1)).orderBy(members.nama).all();
  const departmentsList = db.select().from(departments).where(eq(departments.isActive, 1)).orderBy(departments.namaRuang).all();
  const activeShift = getActiveShift(user?.userId);
  const settingsList = db.select().from(systemSettings).all();

  const settingsMap: Record<string, string> = {};
  settingsList.forEach((s) => {
    settingsMap[s.key] = s.value;
  });

  return {
    user,
    products: productsList,
    categories: categoriesList,
    members: membersList,
    departments: departmentsList,
    activeShift,
    settings: settingsMap,
  };
}

// ==========================================
// CHECKOUT / TRANSAKSI ACTION
// ==========================================
export async function checkoutAction(input: CheckoutInput) {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Sesi telah berakhir. Silakan login kembali." };
  }

  try {
    const result = createTransaction({
      ...input,
      kasirId: user.userId,
    });

    revalidatePath("/");
    return { success: true, data: result };
  } catch (error: unknown) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Terjadi kesalahan saat checkout",
    };
  }
}

// ==========================================
// SHIFT ACTIONS
// ==========================================
export async function openShiftAction(modalAwal: number, catatan?: string) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    const shift = openShift({
      kasirId: user.userId,
      modalAwal,
      catatan,
    });
    revalidatePath("/");
    return { success: true, shift };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal membuka shift" };
  }
}

export async function closeShiftAction(shiftId: number, totalKasFisik: number, catatan?: string) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    const shift = closeShift({
      shiftId,
      totalKasFisik,
      catatan,
      userId: user.userId,
    });
    revalidatePath("/");
    return { success: true, shift };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menutup shift" };
  }
}

export async function addCashMovementAction(
  shiftId: number,
  jenis: "masuk" | "keluar",
  nominal: number,
  keterangan: string
) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    const movement = addShiftCashMovement({
      shiftId,
      jenis,
      nominal,
      keterangan,
      userId: user.userId,
    });
    revalidatePath("/");
    return { success: true, movement };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal mencatat mutasi kas" };
  }
}

// ==========================================
// VOID TRANSAKSI ACTION
// ==========================================
export async function voidTransactionAction(transactionId: number, alasanVoid: string) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    const res = voidTransaction({
      transactionId,
      userId: user.userId,
      alasanVoid,
    });
    revalidatePath("/");
    return { success: true, data: res };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal membatalkan transaksi" };
  }
}

// ==========================================
// PELUNASAN KASBON ACTION
// ==========================================
export async function payReceivableAction(
  receivableId: number,
  nominalBayar: number,
  metodeBayar: "tunai" | "transfer",
  referensiTransfer?: string,
  catatan?: string
) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    const res = payReceivable({
      receivableId,
      nominalBayar,
      metodeBayar,
      referensiTransfer,
      kasirId: user.userId,
      catatan,
    });
    revalidatePath("/");
    return { success: true, data: res };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal memproses pelunasan" };
  }
}

// ==========================================
// CEK LIMIT ANGGOTA / RUANG ACTION
// ==========================================
export async function checkCreditLimitAction(
  borrowerType: "anggota" | "ruang_bidang",
  id: number
) {
  try {
    const credit = checkBorrowerCreditLimit(borrowerType, id);
    return { success: true, credit };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal mengecek limit" };
  }
}

// ==========================================
// MASTER PRODUK & STOK ACTIONS
// ==========================================
export async function saveProductAction(productData: NewProduct, isEdit?: boolean, id?: number) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    if (isEdit && id) {
      const updated = updateProduct(id, productData, user.userId);
      revalidatePath("/");
      return { success: true, product: updated };
    } else {
      const created = createProduct(productData, user.userId);
      revalidatePath("/");
      return { success: true, product: created };
    }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menyimpan produk" };
  }
}

export async function adjustStockAction(
  productId: number,
  jumlah: number,
  jenis: "masuk_pembelian" | "penyesuaian_opname" | "keluar_penjualan",
  keterangan: string
) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    const res = adjustStock({
      productId,
      jumlahPenyesuaian: jumlah,
      jenis,
      keterangan,
      userId: user.userId,
    });
    revalidatePath("/");
    return { success: true, data: res };
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menyesuaikan stok" };
  }
}

export type BulkImportResult =
  | {
      success: true;
      created: number;
      updated: number;
      skipped: number;
      errors: string[];
    }
  | {
      success: false;
      error: string;
    };

export async function bulkImportProductsAction(
  items: BulkImportProductInput[],
  mode: "upsert" | "create_only" = "upsert"
): Promise<BulkImportResult> {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid. Silakan login kembali." };

  try {
    const result = bulkImportProducts(items, user.userId, mode);
    revalidatePath("/");
    return { success: true, ...result };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memproses impor produk",
    };
  }
}


// ==========================================
// DASHBOARD & RIWAYAT ACTIONS
// ==========================================
export async function getDashboardDataAction() {
  const summary = getDashboardSummary();
  const recentTransactions = db
    .select({
      id: transactions.id,
      noTransaksi: transactions.noTransaksi,
      waktu: transactions.waktu,
      customerType: transactions.customerType,
      namaPelanggan: transactions.namaPelanggan,
      totalAkhir: transactions.totalAkhir,
      metodeBayar: transactions.metodeBayar,
      status: transactions.status,
      alasanVoid: transactions.alasanVoid,
    })
    .from(transactions)
    .orderBy(desc(transactions.id))
    .limit(15)
    .all();

  return { summary, recentTransactions };
}

export async function getReceivablesListAction(status?: "belum_lunas" | "lunas") {
  return getReceivables({ status });
}

export async function getShiftHistoryAction() {
  const shiftList = db
    .select()
    .from(shifts)
    .orderBy(desc(shifts.id))
    .limit(20)
    .all();

  return shiftList;
}

export async function getTransactionDetailsAction(transactionId: number) {
  const [trx] = db.select().from(transactions).where(eq(transactions.id, transactionId)).limit(1).all();
  if (!trx) return null;

  const items = db
    .select()
    .from(transactionItems)
    .where(eq(transactionItems.transactionId, transactionId))
    .all();

  const payments = db
    .select()
    .from(transactionPayments)
    .where(eq(transactionPayments.transactionId, transactionId))
    .all();

  return { transaction: trx, items, payments };
}

export async function getTransactionReceiptDataAction(transactionId: number) {
  const [trx] = db.select().from(transactions).where(eq(transactions.id, transactionId)).limit(1).all();
  if (!trx) return null;

  const kasir = db.select().from(users).where(eq(users.id, trx.kasirId)).limit(1).get();
  const member = trx.memberId ? db.select().from(members).where(eq(members.id, trx.memberId)).limit(1).get() : null;
  const dept = trx.departmentId ? db.select().from(departments).where(eq(departments.id, trx.departmentId)).limit(1).get() : null;

  const items = db
    .select({
      id: transactionItems.id,
      productId: transactionItems.productId,
      namaProduk: transactionItems.namaProduk,
      hargaJualSatuan: transactionItems.hargaJualSatuan,
      jumlah: transactionItems.jumlah,
      diskon: transactionItems.diskon,
      subtotal: transactionItems.subtotal,
      catatan: transactionItems.catatan,
      sku: products.sku,
      satuan: products.satuan,
    })
    .from(transactionItems)
    .leftJoin(products, eq(transactionItems.productId, products.id))
    .where(eq(transactionItems.transactionId, transactionId))
    .all();

  const payments = db
    .select()
    .from(transactionPayments)
    .where(eq(transactionPayments.transactionId, transactionId))
    .all();

  const settingsList = db.select().from(systemSettings).all();
  const settingsMap: Record<string, string> = {};
  settingsList.forEach((s) => {
    settingsMap[s.key] = s.value;
  });

  const kasbonPayment = payments.find((p) => p.metodeBayar === "kasbon");
  const tunaiPayment = payments.find((p) => p.metodeBayar === "tunai");

    const targetDeptName =
      trx.customerType === "ruang_bidang"
        ? dept?.namaRuang
        : trx.customerType === "anggota"
        ? member?.unitKerja || "Dinas Kesehatan"
        : undefined;

    const targetDeptPj =
      trx.customerType === "ruang_bidang"
        ? dept?.penanggungJawab
        : trx.customerType === "anggota"
        ? member?.nama
        : undefined;

    return {
      noTransaksi: trx.noTransaksi,
      waktu: trx.waktu,
      kasirNama: kasir?.nama || "Kasir",
      customerType: trx.customerType as "umum" | "anggota" | "ruang_bidang",
      customerName:
        trx.customerType === "ruang_bidang"
          ? dept?.namaRuang
          : trx.customerType === "anggota"
          ? member?.nama
          : trx.namaPelanggan || "Umum",
      memberNip: member?.nip,
      departmentName: targetDeptName,
      departmentPj: targetDeptPj,
      keterangan:
        trx.customerType === "ruang_bidang" || trx.customerType === "anggota"
          ? `Kasbon operasional ${targetDeptName || "Bidang/Ruang"} Dinkes`
          : undefined,
    items: items.map((it) => ({
      kodeItem: it.sku || `PRD-${it.productId}`,
      namaProduk: it.namaProduk,
      satuan: it.satuan || "pcs",
      hargaJualSatuan: it.hargaJualSatuan,
      jumlah: it.jumlah,
      diskon: it.diskon,
      subtotal: it.subtotal,
      catatan: it.catatan || undefined,
    })),
    subtotal: trx.subtotal,
    diskonNominal: trx.diskonNominal,
    totalAkhir: trx.totalAkhir,
    metodeBayar: trx.metodeBayar,
    uangDiterima: tunaiPayment?.uangDiterima || undefined,
    kembalian: tunaiPayment?.kembalian || undefined,
    nominalKasbon: kasbonPayment?.nominal,
    settings: settingsMap,
  };
}

// ==========================================
// MASTER RUANG / BIDANG ACTIONS
// ==========================================
export async function saveDepartmentAction(
  data: {
    namaRuang: string;
    penanggungJawab: string;
    noHpPj?: string;
    limitKasbon?: number;
  },
  isEdit?: boolean,
  id?: number
) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    if (isEdit && id) {
      const updated = db
        .update(departments)
        .set({
          namaRuang: data.namaRuang.trim(),
          penanggungJawab: data.penanggungJawab.trim(),
          noHpPj: data.noHpPj?.trim() || null,
          ...(data.limitKasbon !== undefined ? { limitKasbon: data.limitKasbon } : {}),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(departments.id, id))
        .returning()
        .get();

      revalidatePath("/");
      return { success: true, department: updated };
    } else {
      const created = db
        .insert(departments)
        .values({
          namaRuang: data.namaRuang.trim(),
          penanggungJawab: data.penanggungJawab.trim(),
          noHpPj: data.noHpPj?.trim() || null,
          limitKasbon: data.limitKasbon ?? 1000000,
          isActive: 1,
        })
        .returning()
        .get();

      revalidatePath("/");
      return { success: true, department: created };
    }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menyimpan data ruang/bidang" };
  }
}

// ==========================================
// MASTER ANGGOTA PEGAWAI ACTIONS
// ==========================================
export async function saveMemberAction(
  data: {
    nip: string;
    nama: string;
    unitKerja?: string;
    noHp?: string;
    limitKasbon?: number;
  },
  isEdit?: boolean,
  id?: number
) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    if (isEdit && id) {
      const updated = db
        .update(members)
        .set({
          nip: data.nip.trim(),
          nama: data.nama.trim(),
          unitKerja: data.unitKerja?.trim() || null,
          noHp: data.noHp?.trim() || null,
          ...(data.limitKasbon !== undefined ? { limitKasbon: data.limitKasbon } : {}),
          updatedAt: new Date().toISOString(),
        })
        .where(eq(members.id, id))
        .returning()
        .get();

      revalidatePath("/");
      return { success: true, member: updated };
    } else {
      const created = db
        .insert(members)
        .values({
          nip: data.nip.trim(),
          nama: data.nama.trim(),
          unitKerja: data.unitKerja?.trim() || null,
          noHp: data.noHp?.trim() || null,
          limitKasbon: data.limitKasbon || 500000,
          isActive: 1,
        })
        .returning()
        .get();

      revalidatePath("/");
      return { success: true, member: created };
    }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : "Gagal menyimpan data anggota" };
  }
}

// ==========================================
// BUKU KAS KOPERASI ACTIONS (PENGAMBILAN KAS OLEH PENGELOLA)
// ==========================================
export async function recordCashWithdrawalAction(data: {
  nominal: number;
  namaPengelola: string;
  keterangan: string;
  linkToActiveShift?: boolean;
}) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    let shiftId: number | undefined;
    if (data.linkToActiveShift) {
      const activeShift = getActiveShift(user.userId);
      if (activeShift) {
        shiftId = activeShift.id;
      }
    }

    const ledger = recordCashWithdrawal({
      nominal: data.nominal,
      namaPengelola: data.namaPengelola,
      keterangan: data.keterangan,
      shiftId,
      userId: user.userId,
    });

    revalidatePath("/");
    return { success: true, ledger };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mencatat pengambilan kas",
    };
  }
}

export async function recordManualCashInAction(data: {
  nominal: number;
  sumber: string;
  keterangan: string;
  linkToActiveShift?: boolean;
}) {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    let shiftId: number | undefined;
    if (data.linkToActiveShift) {
      const activeShift = getActiveShift(user.userId);
      if (activeShift) {
        shiftId = activeShift.id;
      }
    }

    const ledger = recordManualCashIn({
      nominal: data.nominal,
      sumber: data.sumber,
      keterangan: data.keterangan,
      shiftId,
      userId: user.userId,
    });

    revalidatePath("/");
    return { success: true, ledger };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal mencatat kas masuk",
    };
  }
}

export async function getCashLedgerDataAction() {
  const user = await getCurrentUser();
  if (!user) return { success: false, error: "Sesi tidak valid" };

  try {
    const summary = getCashLedgerSummary();
    const list = getCashLedgerList();
    return { success: true, summary, list };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Gagal memuat data buku kas",
    };
  }
}

