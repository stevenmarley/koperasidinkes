"use client";

import React, { useState, useEffect } from "react";
import { X, Package, Sparkles, AlertCircle, Calculator, TrendingUp, AlertTriangle } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { saveProductAction } from "@/app/actions";
import type { Category, Product } from "@/lib/db/schema";

interface ProductModalProps {
  isOpen: boolean;
  productToEdit?: Product | null;
  categories: Category[];
  onClose: () => void;
  onSuccess: () => void;
}

const PRESET_MARGINS = [10, 15, 20, 25, 30, 50];

export const ProductModal: React.FC<ProductModalProps> = ({
  isOpen,
  productToEdit,
  categories,
  onClose,
  onSuccess,
}) => {
  const [sku, setSku] = useState("");
  const [barcode, setBarcode] = useState("");
  const [nama, setNama] = useState("");
  const [kategoriId, setKategoriId] = useState<number | undefined>(undefined);
  const [jenis, setJenis] = useState<"barang" | "jasa">("barang");
  const [satuan, setSatuan] = useState("pcs");
  const [hargaBeli, setHargaBeli] = useState("0");
  const [hargaJual, setHargaJual] = useState("0");
  const [selectedMargin, setSelectedMargin] = useState<number | null>(20);
  const [customMargin, setCustomMargin] = useState<string>("");
  const [stok, setStok] = useState("0");
  const [stokMinimum, setStokMinimum] = useState("5");
  const [isFavorite, setIsFavorite] = useState(0);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Kalkulasi harga jual murni dari persentase margin % (FR-27)
  const calculateSellingPrice = (cost: number, marginPct: number): number => {
    if (cost <= 0) return 0;
    return Math.round(cost * (1 + marginPct / 100));
  };

  useEffect(() => {
    if (productToEdit) {
      setSku(productToEdit.sku);
      setBarcode(productToEdit.barcode || "");
      setNama(productToEdit.nama);
      setKategoriId(productToEdit.kategoriId || undefined);
      setJenis(productToEdit.jenis as "barang" | "jasa");
      setSatuan(productToEdit.satuan);
      setHargaBeli(String(productToEdit.hargaBeli));
      setHargaJual(String(productToEdit.hargaJual));
      setStok(String(productToEdit.stok));
      setStokMinimum(String(productToEdit.stokMinimum));
      setIsFavorite(productToEdit.isFavorite);

      if (productToEdit.hargaBeli > 0) {
        const m = Math.round(
          ((productToEdit.hargaJual - productToEdit.hargaBeli) / productToEdit.hargaBeli) * 100
        );
        if (PRESET_MARGINS.includes(m)) {
          setSelectedMargin(m);
          setCustomMargin("");
        } else if (m > 0) {
          setSelectedMargin(null);
          setCustomMargin(String(m));
        } else {
          setSelectedMargin(null);
          setCustomMargin("");
        }
      } else {
        setSelectedMargin(null);
        setCustomMargin("");
      }
    } else {
      // Reset form untuk produk baru
      setSku(`BRG-${Date.now().toString().slice(-4)}`);
      setBarcode("");
      setNama("");
      setKategoriId(categories[0]?.id);
      setJenis("barang");
      setSatuan("pcs");
      setHargaBeli("0");
      setHargaJual("0");
      setSelectedMargin(20);
      setCustomMargin("");
      setStok("0");
      setStokMinimum("5");
      setIsFavorite(0);
    }
    setErrorMsg(null);
  }, [productToEdit, isOpen, categories]);

  if (!isOpen) return null;

  const numHargaBeli = parseInt(hargaBeli, 10) || 0;
  const numHargaJual = parseInt(hargaJual, 10) || 0;
  const profit = numHargaJual - numHargaBeli;
  const isLoss = numHargaJual < numHargaBeli && numHargaBeli > 0;
  const isBreakEven = numHargaJual === numHargaBeli && numHargaBeli > 0;

  // Klik tombol Preset Margin Keuntungan
  const handleApplyPreset = (percent: number) => {
    setSelectedMargin(percent);
    setCustomMargin("");
    if (numHargaBeli > 0) {
      const newPrice = calculateSellingPrice(numHargaBeli, percent);
      setHargaJual(String(newPrice));
    }
  };

  // Ubah Harga Beli / HPP secara langsung
  const handleHargaBeliChange = (val: string) => {
    let cleanVal = val;
    if (cleanVal.length > 1 && cleanVal.startsWith("0")) {
      cleanVal = cleanVal.replace(/^0+/, "") || "0";
    }
    setHargaBeli(cleanVal);
    const cost = parseInt(cleanVal, 10) || 0;
    const currentMargin =
      selectedMargin !== null
        ? selectedMargin
        : customMargin
        ? parseFloat(customMargin)
        : null;

    if (currentMargin !== null && !isNaN(currentMargin) && cost > 0) {
      const newPrice = calculateSellingPrice(cost, currentMargin);
      setHargaJual(String(newPrice));
    }
  };

  // Ubah Harga Jual secara langsung
  const handleHargaJualChange = (val: string) => {
    let cleanVal = val;
    if (cleanVal.length > 1 && cleanVal.startsWith("0")) {
      cleanVal = cleanVal.replace(/^0+/, "") || "0";
    }
    setHargaJual(cleanVal);
    const jual = parseInt(cleanVal, 10) || 0;
    if (numHargaBeli > 0 && jual > 0) {
      const matched = PRESET_MARGINS.find((m) => {
        const expected = calculateSellingPrice(numHargaBeli, m);
        return expected === jual;
      });
      if (matched !== undefined) {
        setSelectedMargin(matched);
        setCustomMargin("");
      } else {
        setSelectedMargin(null);
        const actualMargin = ((jual - numHargaBeli) / numHargaBeli) * 100;
        setCustomMargin(actualMargin > 0 ? actualMargin.toFixed(1) : "");
      }
    } else {
      setSelectedMargin(null);
    }
  };

  // Ubah Custom Margin %
  const handleCustomMarginChange = (val: string) => {
    setCustomMargin(val);
    setSelectedMargin(null);
    const pct = parseFloat(val);
    if (!isNaN(pct) && numHargaBeli > 0) {
      const newPrice = calculateSellingPrice(numHargaBeli, pct);
      setHargaJual(String(newPrice));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (!nama.trim()) throw new Error("Nama produk/jasa wajib diisi");
      if (!sku.trim()) throw new Error("Kode SKU wajib diisi");

      const payload = {
        sku: sku.trim(),
        barcode: barcode.trim() || null,
        nama: nama.trim(),
        kategoriId: kategoriId || null,
        jenis,
        satuan: satuan.trim() || "pcs",
        hargaBeli: numHargaBeli,
        hargaJual: numHargaJual,
        stok: jenis === "barang" ? parseInt(stok, 10) || 0 : 0,
        stokMinimum: jenis === "barang" ? parseInt(stokMinimum, 10) || 0 : 0,
        isFavorite,
        isActive: 1,
      };

      const res = await saveProductAction(payload, !!productToEdit, productToEdit?.id);
      if (!res.success) throw new Error(res.error || "Gagal menyimpan produk");

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="relative flex flex-col max-h-[92vh] w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <Package className="h-5 w-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800">
              {productToEdit ? "Edit Barang / Jasa" : "Tambah Barang / Jasa Baru"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Toggle Jenis Produk */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Jenis Item
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setJenis("barang");
                  setSatuan("pcs");
                }}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition ${
                  jenis === "barang"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Package className="h-4 w-4" />
                Barang Fisik (ATK ber-stok)
              </button>

              <button
                type="button"
                onClick={() => {
                  setJenis("jasa");
                  setSatuan("lembar");
                  setStok("0");
                }}
                className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition ${
                  jenis === "jasa"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Sparkles className="h-4 w-4" />
                Jasa (Fotocopy/Jilid tanpa stok)
              </button>
            </div>
          </div>

          {/* Nama & Kategori */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Produk / Jasa</label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Kertas HVS A4 70gr atau Fotocopy A4 B/W"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={kategoriId || ""}
                onChange={(e) => setKategoriId(Number(e.target.value) || undefined)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden bg-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nama}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* SKU, Barcode, Satuan */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kode / SKU</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Barcode (Opsional)</label>
              <input
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="Scan barcode disini"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Satuan</label>
              <input
                type="text"
                value={satuan}
                onChange={(e) => setSatuan(e.target.value)}
                placeholder="pcs, lembar, rim, pack"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
              />
            </div>
          </div>

          {/* Penetapan Harga & Kalkulator Margin (FR-27, FR-28) */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Calculator className="h-4 w-4 text-emerald-600" />
                Penetapan Harga & Margin Keuntungan
              </span>
              <span className="text-[11px] text-slate-500">Harga jual seragam untuk anggota & umum</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Harga Beli / HPP (Rp)
                  </label>
                  {numHargaBeli > 0 && (
                    <span className="text-[10px] text-slate-500 font-mono">
                      {formatRupiah(numHargaBeli)}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  value={hargaBeli}
                  onChange={(e) => handleHargaBeliChange(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden transition"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Harga Jual Satuan (Rp)
                  </label>
                  {numHargaJual > 0 && (
                    <span className="text-[10px] text-emerald-700 font-mono font-medium">
                      {formatRupiah(numHargaJual)}
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  value={hargaJual}
                  onChange={(e) => handleHargaJualChange(e.target.value)}
                  placeholder="0"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono font-bold text-emerald-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden transition"
                />
              </div>
            </div>

            {/* Quick Margin Calculation & Presets */}
            <div className="pt-1 border-t border-slate-200/60">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-slate-700 flex items-center gap-1.5">
                  <span>Preset Margin:</span>
                  {selectedMargin !== null && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      +{selectedMargin}%
                    </span>
                  )}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PRESET_MARGINS.map((m) => {
                    const isActive = selectedMargin === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => handleApplyPreset(m)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                          isActive
                            ? "bg-emerald-600 text-white shadow-xs ring-2 ring-emerald-200 border border-emerald-600"
                            : "bg-white text-slate-700 border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800"
                        }`}
                      >
                        +{m}%
                      </button>
                    );
                  })}
                  {/* Custom Margin Input */}
                  <div className="flex items-center rounded-lg border border-slate-200 bg-white px-2 py-0.5 focus-within:border-emerald-500 focus-within:ring-1 focus-within:ring-emerald-200">
                    <span className="text-[11px] text-slate-400 mr-1">+</span>
                    <input
                      type="number"
                      placeholder="Kustom"
                      value={customMargin}
                      onChange={(e) => handleCustomMarginChange(e.target.value)}
                      className="w-12 text-xs font-semibold text-slate-700 outline-hidden"
                      min="0"
                      max="500"
                    />
                    <span className="text-[11px] text-slate-400">%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Indikator Laba Kotor per Unit */}
            {numHargaBeli > 0 && numHargaJual > 0 && profit > 0 && (
              <div className="rounded-xl bg-emerald-50/90 border border-emerald-200/80 p-3 text-xs flex items-center gap-2.5 shadow-2xs">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-white shrink-0">
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-[11px] text-emerald-800 font-medium">Laba Kotor per Unit:</div>
                  <div className="text-sm font-bold text-emerald-900 font-mono">
                    +{formatRupiah(profit)}
                  </div>
                </div>
              </div>
            )}

            {isBreakEven && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-800 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>Harga jual sama dengan harga beli (Impas / Laba Rp 0).</span>
              </div>
            )}

            {isLoss && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                  <span>⚠️ Peringatan: Harga jual lebih rendah dari modal HPP!</span>
                </div>
                <span className="font-mono font-bold text-red-800">
                  Rugi: -{formatRupiah(Math.abs(profit))}
                </span>
              </div>
            )}
          </div>

          {/* Stok (Hanya untuk Barang Fisik) */}
          {jenis === "barang" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Stok Fisik Saat Ini</label>
                <input
                  type="number"
                  value={stok}
                  onChange={(e) => setStok(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Batas Stok Minimum (Peringatan)
                </label>
                <input
                  type="number"
                  value={stokMinimum}
                  onChange={(e) => setStokMinimum(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>
          )}

          {/* Checkbox Tombol Cepat Favorit di Layar POS */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="isFavorite"
              checked={isFavorite === 1}
              onChange={(e) => setIsFavorite(e.target.checked ? 1 : 0)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="isFavorite" className="text-xs font-medium text-slate-700 cursor-pointer">
              Tampilkan di Tombol Cepat Favorit Layar Kasir POS
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? "Menyimpan..." : "Simpan Data Produk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
