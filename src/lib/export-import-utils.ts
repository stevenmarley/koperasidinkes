import * as XLSX from "xlsx";
import type { Product, Category } from "@/lib/db/schema";
import type { BulkImportProductInput } from "@/lib/services";

/**
 * Buat map dari kategori ID ke nama kategori
 */
export function getCategoryMap(categories: Category[]) {
  const map = new Map<number, string>();
  for (const c of categories) {
    map.set(c.id, c.nama);
  }
  return map;
}

/**
 * Format satu baris data barang/jasa untuk diekspor
 */
export function formatExportRow(p: Product, categoryMap: Map<number, string>) {
  return {
    "SKU": p.sku,
    "Barcode": p.barcode || "",
    "Nama Produk / Jasa": p.nama,
    "Kategori": p.kategoriId ? categoryMap.get(p.kategoriId) || "" : "",
    "Jenis": p.jenis,
    "Satuan": p.satuan || "pcs",
    "Harga Beli (HPP)": p.hargaBeli,
    "Harga Jual": p.hargaJual,
    "Stok Fisik": p.jenis === "jasa" ? 0 : p.stok,
    "Stok Minimum": p.jenis === "jasa" ? 0 : p.stokMinimum,
    "Favorit": p.isFavorite ? "Ya" : "Tidak",
    "Status": p.isActive ? "Aktif" : "Nonaktif",
  };
}

/**
 * Ekspor data barang & jasa ke file Excel (.xlsx)
 */
export function exportProductsToExcel(
  products: Product[],
  categories: Category[],
  filename: string = "Data_Master_Barang_Jasa_Koperasi"
) {
  const categoryMap = getCategoryMap(categories);
  const data = products.map((p) => formatExportRow(p, categoryMap));

  const worksheet = XLSX.utils.json_to_sheet(data);

  // Set lebar kolom otomatis agar rapi
  worksheet["!cols"] = [
    { wch: 14 }, // SKU
    { wch: 16 }, // Barcode
    { wch: 38 }, // Nama Produk / Jasa
    { wch: 28 }, // Kategori
    { wch: 10 }, // Jenis
    { wch: 10 }, // Satuan
    { wch: 16 }, // Harga Beli (HPP)
    { wch: 16 }, // Harga Jual
    { wch: 12 }, // Stok Fisik
    { wch: 14 }, // Stok Minimum
    { wch: 10 }, // Favorit
    { wch: 10 }, // Status
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Master_Barang_Jasa");

  const finalName = `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(workbook, finalName);
}

/**
 * Ekspor data barang & jasa ke file CSV (.csv) dengan UTF-8 BOM
 */
export function exportProductsToCsv(
  products: Product[],
  categories: Category[],
  filename: string = "Data_Master_Barang_Jasa_Koperasi"
) {
  const categoryMap = getCategoryMap(categories);
  const data = products.map((p) => formatExportRow(p, categoryMap));

  const worksheet = XLSX.utils.json_to_sheet(data);
  const csvContent = XLSX.utils.sheet_to_csv(worksheet, { FS: ";" });

  // Tambahkan BOM agar Microsoft Excel membukanya dengan encoding UTF-8 yang benar
  const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Unduh Template Kosong untuk Impor Barang & Jasa
 */
export function downloadProductTemplate(format: "xlsx" | "csv" = "xlsx") {
  const sampleData = [
    {
      "SKU": "ATK-CONTOH",
      "Barcode": "8991234567890",
      "Nama Produk / Jasa": "Buku Tulis Sidu 38 Lembar",
      "Kategori": "Alat Tulis Kantor (ATK)",
      "Jenis": "barang",
      "Satuan": "pcs",
      "Harga Beli (HPP)": 3500,
      "Harga Jual": 5000,
      "Stok Fisik": 50,
      "Stok Minimum": 5,
      "Favorit": "Ya",
      "Status": "Aktif",
    },
    {
      "SKU": "FCP-CONTOH",
      "Barcode": "",
      "Nama Produk / Jasa": "Fotocopy HVS A4 Bolak Balik",
      "Kategori": "Jasa Fotocopy & Cetak",
      "Jenis": "jasa",
      "Satuan": "lembar",
      "Harga Beli (HPP)": 150,
      "Harga Jual": 300,
      "Stok Fisik": 0,
      "Stok Minimum": 0,
      "Favorit": "Ya",
      "Status": "Aktif",
    },
  ];

  if (format === "csv") {
    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    const csvContent = XLSX.utils.sheet_to_csv(worksheet, { FS: ";" });
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "Template_Import_Barang_Jasa.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  // Excel Format (.xlsx) dengan Sheet Petunjuk Pengisian
  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet["!cols"] = [
    { wch: 16 }, // SKU
    { wch: 18 }, // Barcode
    { wch: 35 }, // Nama
    { wch: 28 }, // Kategori
    { wch: 12 }, // Jenis
    { wch: 12 }, // Satuan
    { wch: 18 }, // Harga Beli
    { wch: 18 }, // Harga Jual
    { wch: 14 }, // Stok
    { wch: 14 }, // Stok Minimum
    { wch: 10 }, // Favorit
    { wch: 10 }, // Status
  ];

  const instructions = [
    {
      "Kolom": "SKU",
      "Wajib?": "YA",
      "Keterangan": "Kode unik barang/jasa. Digunakan sebagai acuan update data (Upsert).",
      "Contoh": "ATK-001",
    },
    {
      "Kolom": "Barcode",
      "Wajib?": "TIDAK",
      "Keterangan": "Nomor barcode fisik kemasan (EAN/UPC) untuk pemindai barcode.",
      "Contoh": "8991234567890",
    },
    {
      "Kolom": "Nama Produk / Jasa",
      "Wajib?": "YA",
      "Keterangan": "Nama lengkap barang atau nama jasa fotocopy/cetak.",
      "Contoh": "Pulpen Pilot Ballliner Hitam",
    },
    {
      "Kolom": "Kategori",
      "Wajib?": "TIDAK",
      "Keterangan": "Nama kategori. Jika kategori belum ada di sistem, otomatis akan dibuatkan.",
      "Contoh": "Alat Tulis Kantor (ATK)",
    },
    {
      "Kolom": "Jenis",
      "Wajib?": "YA",
      "Keterangan": "Isi 'barang' untuk ATK fisik (ada stok), atau 'jasa' untuk fotocopy/jilid (tanpa stok).",
      "Contoh": "barang",
    },
    {
      "Kolom": "Satuan",
      "Wajib?": "YA",
      "Keterangan": "Satuan penjualan: pcs, lembar, rim, pack, dus, set, rol, dll.",
      "Contoh": "pcs",
    },
    {
      "Kolom": "Harga Beli (HPP)",
      "Wajib?": "YA",
      "Keterangan": "Harga modal/pembelian per satuan (angka bulat tanpa titik/koma Rupiah).",
      "Contoh": "3500",
    },
    {
      "Kolom": "Harga Jual",
      "Wajib?": "YA",
      "Keterangan": "Harga jual seragam ke pembeli (angka bulat tanpa titik/koma Rupiah).",
      "Contoh": "5000",
    },
    {
      "Kolom": "Stok Fisik",
      "Wajib?": "YA (Barang)",
      "Keterangan": "Jumlah stok awal barang fisik di toko. Untuk jasa fotocopy, isi 0.",
      "Contoh": "50",
    },
    {
      "Kolom": "Stok Minimum",
      "Wajib?": "TIDAK",
      "Keterangan": "Batas peringatan stok menipis di dashboard. Default: 5.",
      "Contoh": "5",
    },
    {
      "Kolom": "Favorit",
      "Wajib?": "TIDAK",
      "Keterangan": "Isi 'Ya' untuk tombol cepat di kasir POS, atau 'Tidak'.",
      "Contoh": "Ya",
    },
    {
      "Kolom": "Status",
      "Wajib?": "TIDAK",
      "Keterangan": "Isi 'Aktif' agar dapat dijual, atau 'Nonaktif' untuk mengarsipkan.",
      "Contoh": "Aktif",
    },
  ];

  const instructionSheet = XLSX.utils.json_to_sheet(instructions);
  instructionSheet["!cols"] = [
    { wch: 22 },
    { wch: 12 },
    { wch: 75 },
    { wch: 30 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Template_Data");
  XLSX.utils.book_append_sheet(workbook, instructionSheet, "Petunjuk_Pengisian");

  XLSX.writeFile(workbook, "Template_Import_Barang_Jasa.xlsx");
}

/**
 * Normalisasi nama header kolom agar fleksibel
 */
function normalizeHeader(h: string): string {
  return String(h || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .trim();
}

/**
 * Parse angka dari string yang mungkin mengandung format Rp atau koma
 */
function parseCleanNumber(val: any, fallback: number = 0): number {
  if (typeof val === "number") return isNaN(val) ? fallback : val;
  if (!val) return fallback;
  const cleaned = String(val)
    .replace(/[^0-9.-]/g, "")
    .trim();
  const parsed = Number(cleaned);
  return isNaN(parsed) ? fallback : parsed;
}

export interface ParsedImportRow {
  index: number;
  data: BulkImportProductInput;
  isValid: boolean;
  errors: string[];
  isUpdate?: boolean;
}

/**
 * Membaca dan memvalidasi file Excel / CSV yang diunggah pengguna
 */
export async function parseProductFile(
  file: File,
  existingSkus: Set<string>
): Promise<{
  rows: ParsedImportRow[];
  totalRows: number;
  newCount: number;
  updateCount: number;
  errorCount: number;
  globalErrors: string[];
}> {
  const globalErrors: string[] = [];

  try {
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: "array" });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        rows: [],
        totalRows: 0,
        newCount: 0,
        updateCount: 0,
        errorCount: 0,
        globalErrors: ["File tidak memiliki lembar kerja (worksheet)."],
      };
    }

    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(firstSheet, { defval: "" });

    if (rawData.length === 0) {
      return {
        rows: [],
        totalRows: 0,
        newCount: 0,
        updateCount: 0,
        errorCount: 0,
        globalErrors: ["Lembar kerja Excel/CSV kosong tidak memiliki data."],
      };
    }

    // Mapping header baris pertama
    const sampleRow = rawData[0];
    const headerMap: Record<string, string> = {};

    for (const rawKey of Object.keys(sampleRow)) {
      const norm = normalizeHeader(rawKey);

      if (["sku", "kode", "kodebarang", "kodeproduk", "skubarang"].includes(norm)) {
        headerMap["sku"] = rawKey;
      } else if (["barcode", "kodebarcode", "barcodeno"].includes(norm)) {
        headerMap["barcode"] = rawKey;
      } else if (
        [
          "nama",
          "namaproduk",
          "namabarang",
          "namaprodukjasa",
          "namabarangjasa",
          "item",
          "namabarangdanfotocopy",
        ].includes(norm)
      ) {
        headerMap["nama"] = rawKey;
      } else if (["kategori", "kategorinama", "namakategori", "category"].includes(norm)) {
        headerMap["kategori"] = rawKey;
      } else if (["jenis", "tipe", "type", "jenisproduk"].includes(norm)) {
        headerMap["jenis"] = rawKey;
      } else if (["satuan", "unit", "uom"].includes(norm)) {
        headerMap["satuan"] = rawKey;
      } else if (
        [
          "hargabeli",
          "hpp",
          "hargamodal",
          "buyprice",
          "hargabelihpp",
          "hargabeliunit",
        ].includes(norm)
      ) {
        headerMap["hargaBeli"] = rawKey;
      } else if (["hargajual", "harga", "sellprice", "hargajualsatuan"].includes(norm)) {
        headerMap["hargaJual"] = rawKey;
      } else if (["stok", "stokfisik", "stokawal", "stock", "qty"].includes(norm)) {
        headerMap["stok"] = rawKey;
      } else if (
        [
          "stokminimum",
          "stokmin",
          "minstok",
          "minimumstok",
          "batasminimum",
        ].includes(norm)
      ) {
        headerMap["stokMinimum"] = rawKey;
      } else if (["favorit", "favorite", "isfavorite", "tombolcepat"].includes(norm)) {
        headerMap["favorit"] = rawKey;
      } else if (["status", "aktif", "isactive", "statusaktif"].includes(norm)) {
        headerMap["status"] = rawKey;
      }
    }

    if (!headerMap["sku"] && !headerMap["nama"]) {
      return {
        rows: [],
        totalRows: 0,
        newCount: 0,
        updateCount: 0,
        errorCount: 0,
        globalErrors: [
          "Format kolom tidak dikenali. Pastikan terdapat kolom 'SKU' dan 'Nama Produk / Jasa'. Silakan unduh template impor untuk format yang benar.",
        ],
      };
    }

    const rows: ParsedImportRow[] = [];
    const seenSkusInFile = new Set<string>();
    let newCount = 0;
    let updateCount = 0;
    let errorCount = 0;

    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      const rowNum = i + 2; // Mengingat baris 1 adalah header Excel

      const rawSku = headerMap["sku"] ? String(row[headerMap["sku"]] || "").trim() : "";
      const rawBarcode = headerMap["barcode"] ? String(row[headerMap["barcode"]] || "").trim() : "";
      const rawNama = headerMap["nama"] ? String(row[headerMap["nama"]] || "").trim() : "";
      const rawKategori = headerMap["kategori"] ? String(row[headerMap["kategori"]] || "").trim() : "";
      const rawJenis = headerMap["jenis"] ? String(row[headerMap["jenis"]] || "").toLowerCase().trim() : "";
      const rawSatuan = headerMap["satuan"] ? String(row[headerMap["satuan"]] || "").trim() : "";
      const rawHpp = headerMap["hargaBeli"] ? parseCleanNumber(row[headerMap["hargaBeli"]], 0) : 0;
      const rawHargaJual = headerMap["hargaJual"] ? parseCleanNumber(row[headerMap["hargaJual"]], 0) : 0;
      const rawStok = headerMap["stok"] ? parseCleanNumber(row[headerMap["stok"]], 0) : 0;
      const rawStokMin = headerMap["stokMinimum"] ? parseCleanNumber(row[headerMap["stokMinimum"]], 5) : 5;
      const rawFav = headerMap["favorit"] ? String(row[headerMap["favorit"]] || "").toLowerCase().trim() : "";
      const rawStatus = headerMap["status"] ? String(row[headerMap["status"]] || "").toLowerCase().trim() : "";

      // Lewati baris yang benar-benar kosong
      if (!rawSku && !rawNama && rawHargaJual === 0) {
        continue;
      }

      const rowErrors: string[] = [];

      if (!rawSku) {
        rowErrors.push("SKU tidak boleh kosong");
      } else if (seenSkusInFile.has(rawSku.toLowerCase())) {
        rowErrors.push(`SKU duplikat dalam file: ${rawSku}`);
      } else {
        seenSkusInFile.add(rawSku.toLowerCase());
      }

      if (!rawNama) {
        rowErrors.push("Nama produk/jasa tidak boleh kosong");
      }

      const jenis: "barang" | "jasa" =
        rawJenis.includes("jasa") || rawJenis.includes("service") ? "jasa" : "barang";

      const isFav = ["ya", "yes", "1", "true", "y"].includes(rawFav);
      const isAct = !["nonaktif", "tidak", "no", "0", "false", "non-aktif"].includes(rawStatus);

      const isUpdate = existingSkus.has(rawSku.toLowerCase());

      const parsedItem: BulkImportProductInput = {
        sku: rawSku,
        barcode: rawBarcode || null,
        nama: rawNama,
        kategoriNama: rawKategori || null,
        jenis,
        satuan: rawSatuan || (jenis === "jasa" ? "lembar" : "pcs"),
        hargaBeli: rawHpp,
        hargaJual: rawHargaJual,
        stok: jenis === "jasa" ? 0 : rawStok,
        stokMinimum: jenis === "jasa" ? 0 : rawStokMin,
        isFavorite: isFav ? 1 : 0,
        isActive: isAct ? 1 : 0,
      };

      const isValid = rowErrors.length === 0;

      if (!isValid) {
        errorCount++;
      } else if (isUpdate) {
        updateCount++;
      } else {
        newCount++;
      }

      rows.push({
        index: rowNum,
        data: parsedItem,
        isValid,
        errors: rowErrors,
        isUpdate,
      });
    }

    return {
      rows,
      totalRows: rows.length,
      newCount,
      updateCount,
      errorCount,
      globalErrors,
    };
  } catch (err: unknown) {
    return {
      rows: [],
      totalRows: 0,
      newCount: 0,
      updateCount: 0,
      errorCount: 0,
      globalErrors: [
        `Gagal membaca file: ${err instanceof Error ? err.message : "Format berkas tidak valid"}`,
      ],
    };
  }
}
