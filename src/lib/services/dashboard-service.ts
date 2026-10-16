import { eq, and, sql, desc, gte } from "drizzle-orm";
import { db } from "../db";
import {
  transactions,
  transactionItems,
  products,
  receivables,
} from "../db/schema";

export function getDashboardSummary() {
  const now = new Date();
  
  // Tanggal awal hari ini (lokal)
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  
  // Tanggal awal bulan ini (lokal)
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  // 1. Penjualan Hari Ini
  const todayTrx = db
    .select({
      totalOmset: sql<number>`COALESCE(SUM(${transactions.totalAkhir}), 0)`,
      totalTrx: sql<number>`COUNT(${transactions.id})`,
    })
    .from(transactions)
    .where(
      and(
        gte(transactions.waktu, todayStart),
        eq(transactions.status, "selesai")
      )
    )
    .get();

  // 2. Laba Kotor Hari Ini (Penjualan - HPP)
  const todayProfit = db
    .select({
      grossProfit: sql<number>`COALESCE(SUM(${transactionItems.subtotal} - (${transactionItems.hargaBeliSatuan} * ${transactionItems.jumlah})), 0)`,
    })
    .from(transactionItems)
    .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
    .where(
      and(
        gte(transactions.waktu, todayStart),
        eq(transactions.status, "selesai")
      )
    )
    .get();

  // 3. Penjualan Bulan Ini
  const monthTrx = db
    .select({
      totalOmset: sql<number>`COALESCE(SUM(${transactions.totalAkhir}), 0)`,
      totalTrx: sql<number>`COUNT(${transactions.id})`,
    })
    .from(transactions)
    .where(
      and(
        gte(transactions.waktu, monthStart),
        eq(transactions.status, "selesai")
      )
    )
    .get();

  // 4. Laba Kotor Bulan Ini
  const monthProfit = db
    .select({
      grossProfit: sql<number>`COALESCE(SUM(${transactionItems.subtotal} - (${transactionItems.hargaBeliSatuan} * ${transactionItems.jumlah})), 0)`,
    })
    .from(transactionItems)
    .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
    .where(
      and(
        gte(transactions.waktu, monthStart),
        eq(transactions.status, "selesai")
      )
    )
    .get();

  // 5. Pemisahan Penjualan Barang vs Jasa Fotocopy Bulan Ini (FR-85)
  const salesByType = db
    .select({
      jenis: transactionItems.jenis,
      omset: sql<number>`COALESCE(SUM(${transactionItems.subtotal}), 0)`,
      qty: sql<number>`COALESCE(SUM(${transactionItems.jumlah}), 0)`,
    })
    .from(transactionItems)
    .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
    .where(
      and(
        gte(transactions.waktu, monthStart),
        eq(transactions.status, "selesai")
      )
    )
    .groupBy(transactionItems.jenis)
    .all();

  const omsetBarang = salesByType.find((s) => s.jenis === "barang")?.omset || 0;
  const omsetJasa = salesByType.find((s) => s.jenis === "jasa")?.omset || 0;

  // 6. Total Piutang Kasbon Belum Lunas
  const unpaidReceivables = db
    .select({
      totalPiutang: sql<number>`COALESCE(SUM(${receivables.sisaPiutang}), 0)`,
      count: sql<number>`COUNT(${receivables.id})`,
    })
    .from(receivables)
    .where(eq(receivables.status, "belum_lunas"))
    .get();

  // 7. Barang Stok Menipis (di bawah stok minimum)
  const lowStockProducts = db
    .select({
      id: products.id,
      sku: products.sku,
      nama: products.nama,
      stok: products.stok,
      stokMinimum: products.stokMinimum,
      satuan: products.satuan,
    })
    .from(products)
    .where(
      and(
        eq(products.jenis, "barang"),
        eq(products.isActive, 1),
        sql`${products.stok} <= ${products.stokMinimum}`
      )
    )
    .orderBy(products.stok)
    .limit(10)
    .all();

  // 8. Produk Terlaris Bulan Ini
  const topProducts = db
    .select({
      namaProduk: transactionItems.namaProduk,
      jenis: transactionItems.jenis,
      totalTerjual: sql<number>`SUM(${transactionItems.jumlah})`,
      totalOmset: sql<number>`SUM(${transactionItems.subtotal})`,
    })
    .from(transactionItems)
    .innerJoin(transactions, eq(transactionItems.transactionId, transactions.id))
    .where(
      and(
        gte(transactions.waktu, monthStart),
        eq(transactions.status, "selesai")
      )
    )
    .groupBy(transactionItems.productId, transactionItems.namaProduk, transactionItems.jenis)
    .orderBy(desc(sql`SUM(${transactionItems.jumlah})`))
    .limit(5)
    .all();

  return {
    today: {
      omset: todayTrx?.totalOmset || 0,
      trxCount: todayTrx?.totalTrx || 0,
      grossProfit: todayProfit?.grossProfit || 0,
    },
    thisMonth: {
      omset: monthTrx?.totalOmset || 0,
      trxCount: monthTrx?.totalTrx || 0,
      grossProfit: monthProfit?.grossProfit || 0,
      omsetBarang,
      omsetJasa,
    },
    receivables: {
      totalOutstanding: unpaidReceivables?.totalPiutang || 0,
      activeDebtorsCount: unpaidReceivables?.count || 0,
    },
    lowStock: {
      count: lowStockProducts.length,
      items: lowStockProducts,
    },
    topSelling: topProducts,
  };
}
