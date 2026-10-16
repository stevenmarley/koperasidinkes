"use client";

import React, { useState, useRef, useMemo } from "react";
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  FileText,
  RefreshCw,
  Info,
  ArrowUpDown,
  Layers,
  Check,
} from "lucide-react";
import type { Product, Category } from "@/lib/db/schema";
import {
  exportProductsToExcel,
  exportProductsToCsv,
  downloadProductTemplate,
  parseProductFile,
  type ParsedImportRow,
} from "@/lib/export-import-utils";
import { bulkImportProductsAction } from "@/app/actions";

interface ProductImportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  categories: Category[];
  onImportSuccess: () => Promise<void>;
  defaultTab?: "import" | "export" | "template";
}

export const ProductImportExportModal: React.FC<ProductImportExportModalProps> = ({
  isOpen,
  onClose,
  products,
  categories,
  onImportSuccess,
  defaultTab = "import",
}) => {
  const [activeTab, setActiveTab] = useState<"import" | "export" | "template">(defaultTab);

  // === STATE IMPORT ===
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [parseResult, setParseResult] = useState<{
    rows: ParsedImportRow[];
    totalRows: number;
    newCount: number;
    updateCount: number;
    errorCount: number;
    globalErrors: string[];
  } | null>(null);
  const [importMode, setImportMode] = useState<"upsert" | "create_only">("upsert");
  const [isImporting, setIsImporting] = useState(false);
  const [importReport, setImportReport] = useState<{
    success: boolean;
    created?: number;
    updated?: number;
    skipped?: number;
    errors?: string[];
    message?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Set existing SKUs for lookup
  const existingSkuSet = useMemo(() => {
    return new Set(products.map((p) => p.sku.toLowerCase().trim()));
  }, [products]);

  // === STATE EXPORT ===
  const [exportJenis, setExportJenis] = useState<string>("all");
  const [exportCategory, setExportCategory] = useState<string>("all");
  const [exportStatus, setExportStatus] = useState<string>("all");
  const [exportStock, setExportStock] = useState<string>("all");
  const [exportFormat, setExportFormat] = useState<"xlsx" | "csv">("xlsx");

  // Filtered products for export
  const filteredExportProducts = useMemo(() => {
    return products.filter((p) => {
      if (exportJenis !== "all" && p.jenis !== exportJenis) return false;
      if (exportCategory !== "all" && String(p.kategoriId) !== exportCategory) return false;
      if (exportStatus === "active" && p.isActive !== 1) return false;
      if (exportStatus === "inactive" && p.isActive !== 0) return false;
      if (exportStock === "low" && (p.jenis === "jasa" || p.stok > p.stokMinimum)) return false;
      if (exportStock === "out" && (p.jenis === "jasa" || p.stok > 0)) return false;
      return true;
    });
  }, [products, exportJenis, exportCategory, exportStatus, exportStock]);

  if (!isOpen) return null;

  // Handle file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsParsing(true);
    setImportReport(null);

    const res = await parseProductFile(file, existingSkuSet);
    setParseResult(res);
    setIsParsing(false);
  };

  // Handle drag and drop
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsParsing(true);
    setImportReport(null);

    const res = await parseProductFile(file, existingSkuSet);
    setParseResult(res);
    setIsParsing(false);
  };

  const handleResetFile = () => {
    setSelectedFile(null);
    setParseResult(null);
    setImportReport(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Execute Import
  const handleExecuteImport = async () => {
    if (!parseResult || parseResult.rows.length === 0) return;

    const validRows = parseResult.rows.filter((r) => r.isValid).map((r) => r.data);
    if (validRows.length === 0) {
      alert("Tidak ada data valid yang dapat diimpor.");
      return;
    }

    setIsImporting(true);
    try {
      const res = await bulkImportProductsAction(validRows, importMode);
      if (res.success) {
        setImportReport({
          success: true,
          created: res.created,
          updated: res.updated,
          skipped: res.skipped,
          errors: res.errors,
          message: `Berhasil mengimpor data: ${res.created} barang baru dibuat, ${res.updated} barang diperbarui.`,
        });
        await onImportSuccess();
      } else {
        setImportReport({
          success: false,
          message: res.error || "Gagal memproses impor.",
        });
      }
    } catch (err: unknown) {
      setImportReport({
        success: false,
        message: err instanceof Error ? err.message : "Terjadi kesalahan tak terduga.",
      });
    } finally {
      setIsImporting(false);
    }
  };

  // Execute Export
  const handleExecuteExport = () => {
    if (filteredExportProducts.length === 0) {
      alert("Tidak ada barang atau jasa yang sesuai dengan filter yang dipilih.");
      return;
    }

    if (exportFormat === "xlsx") {
      exportProductsToExcel(filteredExportProducts, categories);
    } else {
      exportProductsToCsv(filteredExportProducts, categories);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Top Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Ekspor & Impor Master Barang / Jasa
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Koperasi Jasa Syariah Dinas Kesehatan Pidie
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-6 pt-3 border-b border-slate-200 bg-white">
          <button
            onClick={() => setActiveTab("import")}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition ${
              activeTab === "import"
                ? "border-emerald-600 text-emerald-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Upload className="w-4 h-4" />
            Impor dari Excel / CSV
          </button>
          <button
            onClick={() => setActiveTab("export")}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition ${
              activeTab === "export"
                ? "border-emerald-600 text-emerald-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Download className="w-4 h-4" />
            Ekspor Data ({products.length})
          </button>
          <button
            onClick={() => setActiveTab("template")}
            className={`flex items-center gap-2 pb-3 px-3 text-xs font-semibold border-b-2 transition ${
              activeTab === "template"
                ? "border-emerald-600 text-emerald-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FileText className="w-4 h-4" />
            Format Template & Panduan
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* ======================================================== */}
          {/* TAB 1: IMPOR DATA */}
          {/* ======================================================== */}
          {activeTab === "import" && (
            <div className="space-y-5">
              {/* Report Alert if import completed */}
              {importReport && (
                <div
                  className={`p-4 rounded-2xl border ${
                    importReport.success
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-red-50 border-red-200 text-red-900"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {importReport.success ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="text-xs font-bold">{importReport.message}</p>
                      {importReport.errors && importReport.errors.length > 0 && (
                        <div className="mt-2 text-[11px] text-red-700 bg-red-100/60 p-2.5 rounded-xl space-y-1">
                          <p className="font-semibold">Catatan Peringatan / Error:</p>
                          <ul className="list-disc pl-4 space-y-0.5">
                            {importReport.errors.map((err, i) => (
                              <li key={i}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Upload Dropzone */}
              {!selectedFile ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-3xl p-8 text-center cursor-pointer transition bg-slate-50/50 hover:bg-emerald-50/20 group"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                  <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition shadow-sm">
                    <Upload className="w-7 h-7" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-800">
                    Klik atau Seret Berkas Excel / CSV ke Sini
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Mendukung format berkas .xlsx, .xls, dan .csv
                  </p>
                  <div className="flex items-center justify-center gap-2 mt-4">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadProductTemplate("xlsx");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shadow-xs transition"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      Unduh Template Excel (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        downloadProductTemplate("csv");
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 shadow-xs transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-blue-600" />
                      Unduh Template CSV (.csv)
                    </button>
                  </div>
                </div>
              ) : (
                /* Selected File Card & Options */
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-slate-50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                        <FileSpreadsheet className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800">{selectedFile.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {(selectedFile.size / 1024).toFixed(1)} KB • Terbaca oleh sistem
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleResetFile}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                    >
                      Ganti Berkas
                    </button>
                  </div>

                  {/* Parsing Loading */}
                  {isParsing && (
                    <div className="flex items-center justify-center p-8 gap-3 text-slate-500">
                      <RefreshCw className="w-5 h-5 animate-spin text-emerald-600" />
                      <span className="text-xs font-medium">Membaca dan memvalidasi baris data...</span>
                    </div>
                  )}

                  {/* Parsing Result Summary Cards */}
                  {parseResult && !isParsing && (
                    <>
                      {/* Global errors if any */}
                      {parseResult.globalErrors.length > 0 && (
                        <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs">
                          {parseResult.globalErrors.map((err, i) => (
                            <p key={i}>⚠ {err}</p>
                          ))}
                        </div>
                      )}

                      {/* Stat Counters */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                          <span className="text-[10px] font-semibold text-slate-500 uppercase">
                            Total Baris
                          </span>
                          <p className="text-lg font-bold text-slate-800 mt-0.5">
                            {parseResult.totalRows}
                          </p>
                        </div>
                        <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200">
                          <span className="text-[10px] font-semibold text-emerald-700 uppercase">
                            Barang Baru (+)
                          </span>
                          <p className="text-lg font-bold text-emerald-700 mt-0.5">
                            {parseResult.newCount}
                          </p>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-2xl border border-blue-200">
                          <span className="text-[10px] font-semibold text-blue-700 uppercase">
                            Pembaruan (⟳)
                          </span>
                          <p className="text-lg font-bold text-blue-700 mt-0.5">
                            {parseResult.updateCount}
                          </p>
                        </div>
                        <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200">
                          <span className="text-[10px] font-semibold text-amber-700 uppercase">
                            Baris Error (⚠)
                          </span>
                          <p className="text-lg font-bold text-amber-700 mt-0.5">
                            {parseResult.errorCount}
                          </p>
                        </div>
                      </div>

                      {/* Import Option (Upsert vs Create Only) */}
                      <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                        <label className="text-xs font-bold text-slate-800 block">
                          Metode Impor Data:
                        </label>
                        <div className="space-y-1.5 text-xs text-slate-700">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="importMode"
                              checked={importMode === "upsert"}
                              onChange={() => setImportMode("upsert")}
                              className="text-emerald-600 focus:ring-emerald-500"
                            />
                            <span>
                              <strong>Perbarui jika SKU sudah ada</strong> & tambah baru jika belum ada
                              (Rekomendasi)
                            </span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="radio"
                              name="importMode"
                              checked={importMode === "create_only"}
                              onChange={() => setImportMode("create_only")}
                              className="text-emerald-600 focus:ring-emerald-500"
                            />
                            <span>
                              <strong>Hanya tambah barang baru</strong> (Abaikan / lewati jika SKU sudah ada)
                            </span>
                          </label>
                        </div>
                      </div>

                      {/* Data Preview Table */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h4 className="text-xs font-bold text-slate-800">
                            Pratinjau Data (Preview {parseResult.rows.length} Baris):
                          </h4>
                          <span className="text-[11px] text-slate-500 font-medium">
                            Menampilkan data sebelum disimpan ke database
                          </span>
                        </div>
                        <div className="border border-slate-200 rounded-2xl overflow-hidden max-h-60 overflow-y-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-100 text-slate-600 font-semibold sticky top-0 z-10">
                              <tr>
                                <th className="p-2.5">Status</th>
                                <th className="p-2.5">SKU</th>
                                <th className="p-2.5">Nama Produk / Jasa</th>
                                <th className="p-2.5">Jenis</th>
                                <th className="p-2.5">Kategori</th>
                                <th className="p-2.5 text-right">Harga Beli</th>
                                <th className="p-2.5 text-right">Harga Jual</th>
                                <th className="p-2.5 text-center">Stok</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {parseResult.rows.map((row) => (
                                <tr
                                  key={row.index}
                                  className={
                                    !row.isValid
                                      ? "bg-red-50/60"
                                      : row.isUpdate
                                      ? "hover:bg-blue-50/40"
                                      : "hover:bg-slate-50"
                                  }
                                >
                                  <td className="p-2.5">
                                    {!row.isValid ? (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800">
                                        Error
                                      </span>
                                    ) : row.isUpdate ? (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                                        Update
                                      </span>
                                    ) : (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                        Baru
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-2.5 font-mono font-bold text-slate-700">
                                    {row.data.sku}
                                  </td>
                                  <td className="p-2.5 font-medium text-slate-800">
                                    {row.data.nama}
                                    {!row.isValid && (
                                      <span className="block text-[10px] text-red-600 mt-0.5">
                                        {row.errors.join(", ")}
                                      </span>
                                    )}
                                  </td>
                                  <td className="p-2.5">
                                    <span
                                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                                        row.data.jenis === "jasa"
                                          ? "bg-blue-100 text-blue-700"
                                          : "bg-emerald-100 text-emerald-700"
                                      }`}
                                    >
                                      {row.data.jenis}
                                    </span>
                                  </td>
                                  <td className="p-2.5 text-slate-500">
                                    {row.data.kategoriNama || "-"}
                                  </td>
                                  <td className="p-2.5 text-right font-mono text-slate-600">
                                    Rp {(row.data.hargaBeli ?? 0).toLocaleString("id-ID")}
                                  </td>
                                  <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                                    Rp {(row.data.hargaJual ?? 0).toLocaleString("id-ID")}
                                  </td>
                                  <td className="p-2.5 text-center font-mono">
                                    {row.data.jenis === "jasa" ? (
                                      <span className="text-slate-400 italic text-[11px]">-</span>
                                    ) : (
                                      <span>
                                        {row.data.stok} {row.data.satuan}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: EKSPOR DATA */}
          {/* ======================================================== */}
          {activeTab === "export" && (
            <div className="space-y-5">
              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 text-emerald-900 text-xs flex items-start gap-3">
                <Info className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Informasi Ekspor Data</p>
                  <p className="text-emerald-700 mt-0.5">
                    Data yang diekspor berisi seluruh informasi katalog barang ATK dan jasa fotocopy,
                    lengkap dengan HPP, harga jual, stok fisik, dan status. Format hasil ekspor dapat
                    langsung digunakan untuk backup atau diedit untuk diimpor kembali.
                  </p>
                </div>
              </div>

              {/* Filter Options */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jenis Produk / Jasa:
                  </label>
                  <select
                    value={exportJenis}
                    onChange={(e) => setExportJenis(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5 bg-white text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                  >
                    <option value="all">Semua Jenis (Barang ATK & Jasa)</option>
                    <option value="barang">Hanya Barang Fisik ATK</option>
                    <option value="jasa">Hanya Jasa (Fotocopy & Cetak)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Kategori:</label>
                  <select
                    value={exportCategory}
                    onChange={(e) => setExportCategory(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5 bg-white text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                  >
                    <option value="all">Semua Kategori ({categories.length})</option>
                    {categories.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Status Produk:
                  </label>
                  <select
                    value={exportStatus}
                    onChange={(e) => setExportStatus(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5 bg-white text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                  >
                    <option value="all">Semua Status (Aktif & Nonaktif)</option>
                    <option value="active">Hanya Produk Aktif</option>
                    <option value="inactive">Hanya Produk Nonaktif</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kondisi Stok Fisik:
                  </label>
                  <select
                    value={exportStock}
                    onChange={(e) => setExportStock(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 p-2.5 bg-white text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-hidden"
                  >
                    <option value="all">Semua Kondisi Stok</option>
                    <option value="low">Hanya Stok Menipis (≤ Batas Minimum)</option>
                    <option value="out">Hanya Stok Habis (0)</option>
                  </select>
                </div>
              </div>

              {/* Format Pilihan */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Pilih Format Unduhan:</label>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    onClick={() => setExportFormat("xlsx")}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-center gap-3 ${
                      exportFormat === "xlsx"
                        ? "border-emerald-600 bg-emerald-50/40 text-emerald-900"
                        : "border-slate-200 hover:border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">Microsoft Excel (.xlsx)</p>
                      <p className="text-[11px] text-slate-500">
                        Format standar rapi dengan lebar kolom otomatis
                      </p>
                    </div>
                  </div>

                  <div
                    onClick={() => setExportFormat("csv")}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition flex items-center gap-3 ${
                      exportFormat === "csv"
                        ? "border-emerald-600 bg-emerald-50/40 text-emerald-900"
                        : "border-slate-200 hover:border-slate-300 bg-white text-slate-700"
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">Comma Separated (.csv)</p>
                      <p className="text-[11px] text-slate-500">
                        Universal UTF-8 dengan pemisah titik koma
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Summary Counter */}
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                <span className="font-semibold text-slate-700">
                  Total Data yang Akan Diekspor:
                </span>
                <span className="font-bold text-sm text-emerald-700 font-mono">
                  {filteredExportProducts.length} barang / jasa
                </span>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: UNDUH TEMPLATE & PANDUAN */}
          {/* ======================================================== */}
          {activeTab === "template" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/30 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3">
                      <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800">
                      Template Excel (.xlsx) Lengkap
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Termasuk baris contoh pengisian ATK & Jasa Fotocopy serta lembar panduan
                      keterangan tiap kolom.
                    </p>
                  </div>
                  <button
                    onClick={() => downloadProductTemplate("xlsx")}
                    className="mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Template Excel (.xlsx)
                  </button>
                </div>

                <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 flex flex-col justify-between">
                  <div>
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-3">
                      <FileText className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-800">Template CSV (.csv) Ringan</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Cocok untuk diolah di Google Spreadsheet atau sistem lain dengan delimiter titik
                      koma (;).
                    </p>
                  </div>
                  <button
                    onClick={() => downloadProductTemplate("csv")}
                    className="mt-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold shadow-xs transition"
                  >
                    <Download className="w-4 h-4" />
                    Unduh Template CSV (.csv)
                  </button>
                </div>
              </div>

              {/* Tabel Panduan Kolom */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800">
                  Panduan & Format Kolom yang Didukung:
                </h4>
                <div className="border border-slate-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-semibold">
                      <tr>
                        <th className="p-2.5">Nama Kolom</th>
                        <th className="p-2.5">Wajib?</th>
                        <th className="p-2.5">Penjelasan</th>
                        <th className="p-2.5">Contoh Nilai</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-600">
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">SKU</td>
                        <td className="p-2.5 text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2.5">Kode unik barang sebagai penentu apakah data dibuat baru atau diperbarui.</td>
                        <td className="p-2.5 font-mono">ATK-001</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Barcode</td>
                        <td className="p-2.5 text-slate-500">Opsional</td>
                        <td className="p-2.5">Kode barcode produk kemasan untuk scan kasir.</td>
                        <td className="p-2.5 font-mono">8992753011111</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Nama Produk / Jasa</td>
                        <td className="p-2.5 text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2.5">Nama lengkap barang atau jenis layanan fotocopy/cetak.</td>
                        <td className="p-2.5">Buku Tulis Sidu 38 Lembar</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Kategori</td>
                        <td className="p-2.5 text-slate-500">Opsional</td>
                        <td className="p-2.5">Nama kategori. Otomatis dibuatkan jika belum ada di database.</td>
                        <td className="p-2.5">Alat Tulis Kantor (ATK)</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Jenis</td>
                        <td className="p-2.5 text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2.5">Isi <strong>barang</strong> (mengurangi stok fisik) atau <strong>jasa</strong> (tanpa stok).</td>
                        <td className="p-2.5 font-mono">barang</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Satuan</td>
                        <td className="p-2.5 text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2.5">Satuan jual (pcs, lembar, rim, pack, dus, set).</td>
                        <td className="p-2.5 font-mono">pcs</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Harga Beli (HPP)</td>
                        <td className="p-2.5 text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2.5">Harga modal pokok pembelian dalam angka Rupiah bulat.</td>
                        <td className="p-2.5 font-mono">3500</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Harga Jual</td>
                        <td className="p-2.5 text-emerald-700 font-bold">Wajib</td>
                        <td className="p-2.5">Harga jual seragam ke kasir/pembeli.</td>
                        <td className="p-2.5 font-mono">5000</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Stok Fisik</td>
                        <td className="p-2.5 text-slate-500">Barang</td>
                        <td className="p-2.5">Jumlah stok fisik awal. Untuk jenis jasa, isi 0.</td>
                        <td className="p-2.5 font-mono">50</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Stok Minimum</td>
                        <td className="p-2.5 text-slate-500">Opsional</td>
                        <td className="p-2.5">Batas peringatan stok menipis di dashboard. Default: 5.</td>
                        <td className="p-2.5 font-mono">5</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Favorit</td>
                        <td className="p-2.5 text-slate-500">Opsional</td>
                        <td className="p-2.5">Isi &apos;Ya&apos; untuk tombol cepat di kasir POS, atau &apos;Tidak&apos;.</td>
                        <td className="p-2.5">Ya</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-bold text-slate-800">Status</td>
                        <td className="p-2.5 text-slate-500">Opsional</td>
                        <td className="p-2.5">Isi &apos;Aktif&apos; atau &apos;Nonaktif&apos;. Default: Aktif.</td>
                        <td className="p-2.5">Aktif</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/70">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
          >
            Tutup
          </button>

          {activeTab === "import" && parseResult && parseResult.rows.length > 0 && (
            <button
              onClick={handleExecuteImport}
              disabled={isImporting || parseResult.rows.filter((r) => r.isValid).length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition disabled:opacity-50"
            >
              {isImporting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Memproses Impor...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Mulai Impor ({parseResult.rows.filter((r) => r.isValid).length} Data Valid)
                </>
              )}
            </button>
          )}

          {activeTab === "export" && (
            <button
              onClick={handleExecuteExport}
              disabled={filteredExportProducts.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Unduh File {exportFormat.toUpperCase()} ({filteredExportProducts.length} Data)
            </button>
          )}

          {activeTab === "template" && (
            <button
              onClick={() => setActiveTab("import")}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition"
            >
              <Upload className="w-4 h-4" />
              Lanjut ke Halaman Impor
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
