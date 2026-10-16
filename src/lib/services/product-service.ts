import { eq, and, or, like, desc, sql } from "drizzle-orm";
import { db } from "../db";
import {
  products,
  categories,
  priceHistory,
  stockMovements,
  type Product,
  type NewProduct,
} from "../db/schema";
import { logAudit } from "./audit-service";

export interface GetProductsParams {
  search?: string;
  kategoriId?: number;
  jenis?: "barang" | "jasa";
  onlyActive?: boolean;
  onlyFavorite?: boolean;
  lowStockOnly?: boolean;
}

export function getProducts(params: GetProductsParams = {}) {
  const conditions = [];

  if (params.onlyActive !== false) {
    conditions.push(eq(products.isActive, 1));
  }

  if (params.jenis) {
    conditions.push(eq(products.jenis, params.jenis));
  }

  if (params.kategoriId) {
    conditions.push(eq(products.kategoriId, params.kategoriId));
  }

  if (params.onlyFavorite) {
    conditions.push(eq(products.isFavorite, 1));
  }

  if (params.lowStockOnly) {
    conditions.push(
      and(
        eq(products.jenis, "barang"),
        sql`${products.stok} <= ${products.stokMinimum}`
      )
    );
  }

  if (params.search && params.search.trim() !== "") {
    const q = `%${params.search.trim()}%`;
    conditions.push(
      or(
        like(products.nama, q),
        like(products.sku, q),
        like(products.barcode, q)
      )
    );
  }

  const query = db
    .select({
      id: products.id,
      sku: products.sku,
      barcode: products.barcode,
      nama: products.nama,
      kategoriId: products.kategoriId,
      kategoriNama: categories.nama,
      jenis: products.jenis,
      satuan: products.satuan,
      hargaBeli: products.hargaBeli,
      hargaJual: products.hargaJual,
      stok: products.stok,
      stokMinimum: products.stokMinimum,
      isFavorite: products.isFavorite,
      isActive: products.isActive,
      createdAt: products.createdAt,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .leftJoin(categories, eq(products.kategoriId, categories.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(products.isFavorite), products.nama);

  return query.all();
}

export function getProductById(id: number) {
  const [product] = db.select().from(products).where(eq(products.id, id)).limit(1).all();
  return product || null;
}

export function getProductByBarcode(code: string) {
  const cleanCode = code.trim();
  const [product] = db
    .select()
    .from(products)
    .where(or(eq(products.barcode, cleanCode), eq(products.sku, cleanCode)))
    .limit(1)
    .all();
  return product || null;
}

export function createProduct(data: NewProduct, userId: number): Product {
  const result = db.insert(products).values(data).returning().get();

  logAudit({
    userId,
    action: "CREATE_PRODUCT",
    entity: "products",
    entityId: result.id,
    newValues: { ...result },
    description: `Menambahkan produk baru: ${result.nama} (${result.sku})`,
  });

  // Jika produk berupa barang dan memiliki stok awal > 0, catat mutasi stok
  if (result.jenis === "barang" && result.stok > 0) {
    db.insert(stockMovements)
      .values({
        productId: result.id,
        jenis: "penyesuaian_opname",
        jumlah: result.stok,
        stokSebelum: 0,
        stokSesudah: result.stok,
        hargaSatuan: result.hargaBeli,
        referensiId: "STOK-AWAL",
        keterangan: "Saldo stok awal barang",
        userId,
      })
      .run();
  }

  return result;
}

export function updateProduct(
  id: number,
  data: Partial<NewProduct>,
  userId: number,
  alasanPerubahan?: string
): Product {
  const current = getProductById(id);
  if (!current) throw new Error("Produk tidak ditemukan");

  // Periksa apakah ada perubahan harga beli atau harga jual (FR-23, FR-30b)
  const isPriceChanged =
    (data.hargaBeli !== undefined && data.hargaBeli !== current.hargaBeli) ||
    (data.hargaJual !== undefined && data.hargaJual !== current.hargaJual);

  const updated = db
    .update(products)
    .set({
      ...data,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(products.id, id))
    .returning()
    .get();

  // Catat riwayat harga bila berubah
  if (isPriceChanged) {
    db.insert(priceHistory)
      .values({
        productId: id,
        hargaBeliLama: current.hargaBeli,
        hargaBeliBaru: data.hargaBeli ?? current.hargaBeli,
        hargaJualLama: current.hargaJual,
        hargaJualBaru: data.hargaJual ?? current.hargaJual,
        alasan: alasanPerubahan || "Perubahan harga oleh pengguna",
        userId,
      })
      .run();
  }

  logAudit({
    userId,
    action: "UPDATE_PRODUCT",
    entity: "products",
    entityId: id,
    oldValues: { ...current },
    newValues: { ...updated },
    description: `Mengubah data produk: ${updated.nama}`,
  });

  return updated;
}

// Penyesuaian stok manual / opname
export function adjustStock({
  productId,
  jumlahPenyesuaian,
  jenis,
  referensiId,
  keterangan,
  userId,
}: {
  productId: number;
  jumlahPenyesuaian: number;
  jenis: "masuk_pembelian" | "keluar_penjualan" | "penyesuaian_opname" | "retur_pemasok" | "retur_penjualan" | "pemakaian_bahan";
  referensiId?: string;
  keterangan: string;
  userId: number;
}) {
  const current = getProductById(productId);
  if (!current) throw new Error("Produk tidak ditemukan");
  if (current.jenis === "jasa") throw new Error("Jasa tidak memiliki stok");

  const stokSebelum = current.stok;
  const stokSesudah = stokSebelum + jumlahPenyesuaian;

  db.update(products)
    .set({ stok: stokSesudah, updatedAt: new Date().toISOString() })
    .where(eq(products.id, productId))
    .run();

  db.insert(stockMovements)
    .values({
      productId,
      jenis,
      jumlah: jumlahPenyesuaian,
      stokSebelum,
      stokSesudah,
      hargaSatuan: current.hargaBeli,
      referensiId: referensiId || null,
      keterangan,
      userId,
    })
    .run();

  logAudit({
    userId,
    action: "ADJUST_STOCK",
    entity: "products",
    entityId: productId,
    oldValues: { stok: stokSebelum },
    newValues: { stok: stokSesudah },
    description: `Penyesuaian stok ${current.nama}: ${stokSebelum} → ${stokSesudah} (${keterangan})`,
  });

  return { stokSebelum, stokSesudah };
}

export function getAllCategories() {
  return db.select().from(categories).where(eq(categories.isActive, 1)).all();
}

export interface BulkImportProductInput {
  sku: string;
  barcode?: string | null;
  nama: string;
  kategoriNama?: string | null;
  jenis?: "barang" | "jasa";
  satuan?: string;
  hargaBeli?: number;
  hargaJual?: number;
  stok?: number;
  stokMinimum?: number;
  isFavorite?: boolean | number;
  isActive?: boolean | number;
}

export function bulkImportProducts(
  items: BulkImportProductInput[],
  userId: number,
  mode: "upsert" | "create_only" = "upsert"
): { created: number; updated: number; skipped: number; errors: string[] } {
  const existingProducts = db.select().from(products).all();
  const existingBySku = new Map<string, typeof products.$inferSelect>();
  for (const p of existingProducts) {
    existingBySku.set(p.sku.toLowerCase().trim(), p);
  }

  const allCategories = db.select().from(categories).all();
  const categoryMap = new Map<string, number>();
  for (const c of allCategories) {
    categoryMap.set(c.nama.toLowerCase().trim(), c.id);
  }

  let createdCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  const errors: string[] = [];

  for (let i = 0; i < items.length; i++) {
    const row = items[i];
    const rowNum = i + 1;

    if (!row.sku || !row.sku.trim()) {
      errors.push(`Baris ${rowNum}: SKU wajib diisi`);
      continue;
    }
    if (!row.nama || !row.nama.trim()) {
      errors.push(`Baris ${rowNum}: Nama produk/jasa wajib diisi`);
      continue;
    }

    const cleanSku = row.sku.trim();
    const cleanBarcode = row.barcode && row.barcode.trim() ? row.barcode.trim() : null;
    const cleanNama = row.nama.trim();
    const cleanSatuan = row.satuan && row.satuan.trim() ? row.satuan.trim() : "pcs";
    const cleanJenis: "barang" | "jasa" = row.jenis === "jasa" ? "jasa" : "barang";
    const cleanHargaBeli = Math.max(0, Math.round(Number(row.hargaBeli) || 0));
    const cleanHargaJual = Math.max(0, Math.round(Number(row.hargaJual) || 0));
    const cleanStok = cleanJenis === "jasa" ? 0 : Math.max(0, Math.round(Number(row.stok) || 0));
    const cleanStokMin = cleanJenis === "jasa" ? 0 : Math.max(0, Math.round(Number(row.stokMinimum) || 5));
    const isFav = row.isFavorite ? 1 : 0;
    const isAct = row.isActive !== undefined ? (row.isActive ? 1 : 0) : 1;

    // Resolve category
    let resolvedKatId: number | null = null;
    if (row.kategoriNama && row.kategoriNama.trim()) {
      const katKey = row.kategoriNama.trim().toLowerCase();
      if (categoryMap.has(katKey)) {
        resolvedKatId = categoryMap.get(katKey)!;
      } else {
        const partial = Array.from(categoryMap.entries()).find(([k]) => k.includes(katKey) || katKey.includes(k));
        if (partial) {
          resolvedKatId = partial[1];
        } else {
          try {
            const newCat = db.insert(categories).values({ nama: row.kategoriNama.trim() }).returning().get();
            categoryMap.set(katKey, newCat.id);
            resolvedKatId = newCat.id;
          } catch {
            // Ignore if category insert fails
          }
        }
      }
    }

    const existing = existingBySku.get(cleanSku.toLowerCase());

    if (existing) {
      if (mode === "create_only") {
        skippedCount++;
        continue;
      }

      try {
        const updated = updateProduct(
          existing.id,
          {
            nama: cleanNama,
            barcode: cleanBarcode,
            kategoriId: resolvedKatId ?? existing.kategoriId,
            jenis: cleanJenis,
            satuan: cleanSatuan,
            hargaBeli: cleanHargaBeli,
            hargaJual: cleanHargaJual,
            stok: cleanJenis === "barang" ? cleanStok : 0,
            stokMinimum: cleanStokMin,
            isFavorite: isFav,
            isActive: isAct,
          },
          userId,
          "Update massal via impor Excel/CSV"
        );
        existingBySku.set(cleanSku.toLowerCase(), updated);
        updatedCount++;
      } catch (err: unknown) {
        errors.push(`Baris ${rowNum} (${cleanSku}): ${err instanceof Error ? err.message : "Gagal update"}`);
      }
    } else {
      try {
        const created = createProduct(
          {
            sku: cleanSku,
            barcode: cleanBarcode,
            nama: cleanNama,
            kategoriId: resolvedKatId,
            jenis: cleanJenis,
            satuan: cleanSatuan,
            hargaBeli: cleanHargaBeli,
            hargaJual: cleanHargaJual,
            stok: cleanStok,
            stokMinimum: cleanStokMin,
            isFavorite: isFav,
            isActive: isAct,
          },
          userId
        );
        existingBySku.set(cleanSku.toLowerCase(), created);
        createdCount++;
      } catch (err: unknown) {
        errors.push(`Baris ${rowNum} (${cleanSku}): ${err instanceof Error ? err.message : "Gagal membuat produk"}`);
      }
    }
  }

  logAudit({
    userId,
    action: "IMPORT_PRODUCTS",
    entity: "products",
    entityId: "BULK_IMPORT",
    description: `Impor massal produk: ${createdCount} baru dibuat, ${updatedCount} diperbarui, ${skippedCount} dilewati`,
  });

  return { created: createdCount, updated: updatedCount, skipped: skippedCount, errors };
}

