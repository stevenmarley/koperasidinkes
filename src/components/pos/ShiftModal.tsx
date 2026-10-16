"use client";

import React, { useState } from "react";
import { X, Lock, Unlock, AlertCircle, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import {
  openShiftAction,
  closeShiftAction,
  addCashMovementAction,
} from "@/app/actions";
import type { Shift } from "@/lib/db/schema";

interface ShiftModalProps {
  isOpen: boolean;
  mode: "open" | "close" | "cash_movement";
  activeShift: Shift | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const ShiftModal: React.FC<ShiftModalProps> = ({
  isOpen,
  mode,
  activeShift,
  onClose,
  onSuccess,
}) => {
  const [modalAwal, setModalAwal] = useState<string>("200000");
  const [totalKasFisik, setTotalKasFisik] = useState<string>("");
  const [catatan, setCatatan] = useState<string>("");

  // Cash movement state
  const [movementJenis, setMovementJenis] = useState<"masuk" | "keluar">("keluar");
  const [movementNominal, setMovementNominal] = useState<string>("");
  const [movementKeterangan, setMovementKeterangan] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const kasSistem = activeShift?.totalKasSistem || 0;
  const numKasFisik = parseInt(totalKasFisik, 10) || 0;
  const selisih = numKasFisik - kasSistem;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (mode === "open") {
        const val = parseInt(modalAwal, 10);
        if (isNaN(val) || val < 0) throw new Error("Modal awal kas tidak valid");

        const res = await openShiftAction(val, catatan);
        if (!res.success) throw new Error(res.error || "Gagal membuka shift");
      } else if (mode === "close") {
        if (!activeShift) throw new Error("Tidak ada shift aktif");
        const val = parseInt(totalKasFisik, 10);
        if (isNaN(val) || val < 0) throw new Error("Total kas fisik wajib diisi");

        const res = await closeShiftAction(activeShift.id, val, catatan);
        if (!res.success) throw new Error(res.error || "Gagal menutup shift");
      } else if (mode === "cash_movement") {
        if (!activeShift) throw new Error("Tidak ada shift aktif");
        const val = parseInt(movementNominal, 10);
        if (isNaN(val) || val <= 0) throw new Error("Nominal mutasi kas tidak valid");
        if (!movementKeterangan.trim()) throw new Error("Keterangan mutasi kas wajib diisi");

        const res = await addCashMovementAction(
          activeShift.id,
          movementJenis,
          val,
          movementKeterangan
        );
        if (!res.success) throw new Error(res.error || "Gagal mencatat mutasi kas");
      }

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
      <div className="relative flex flex-col w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2">
            {mode === "open" ? (
              <Unlock className="h-5 w-5 text-emerald-600" />
            ) : mode === "close" ? (
              <Lock className="h-5 w-5 text-amber-600" />
            ) : (
              <ArrowUpRight className="h-5 w-5 text-blue-600" />
            )}
            <h3 className="font-bold text-slate-800">
              {mode === "open"
                ? "Buka Shift Kasir Baru"
                : mode === "close"
                ? "Tutup Shift & Rekonsiliasi Kas"
                : "Catat Kas Operasional Shift"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === "open" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500 leading-relaxed">
                Masukkan saldo modal awal uang tunai yang ada di laci kas sebelum memulai transaksi kasir.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Modal Awal Kas (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400 text-sm">
                    Rp
                  </span>
                  <input
                    type="number"
                    required
                    value={modalAwal}
                    onChange={(e) => setModalAwal(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-base font-bold text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan / Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: Shift Pagi Kasir Dinkes"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
                />
              </div>
            </div>
          )}

          {mode === "close" && (
            <div className="space-y-3">
              {/* Box Kas Sistem */}
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Modal Awal Kas:</span>
                  <span className="font-mono">{formatRupiah(activeShift?.modalAwal || 0)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1.5">
                  <span>Total Kas Seharusnya (Sistem):</span>
                  <span className="font-mono text-emerald-700 text-sm">{formatRupiah(kasSistem)}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Total Uang Tunai Fisik di Laci Kas (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400 text-sm">
                    Rp
                  </span>
                  <input
                    type="number"
                    required
                    value={totalKasFisik}
                    onChange={(e) => setTotalKasFisik(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-base font-bold text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden font-mono"
                  />
                </div>
              </div>

              {/* Status Selisih Kas */}
              <div
                className={`rounded-xl p-3 border text-xs flex justify-between items-center ${
                  selisih === 0
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : selisih > 0
                    ? "bg-blue-50 border-blue-200 text-blue-900"
                    : "bg-red-50 border-red-200 text-red-900"
                }`}
              >
                <span>
                  {selisih === 0
                    ? "Status: Kas Sesuai (Balance)"
                    : selisih > 0
                    ? "Status: Kas Fisik Berlebih"
                    : "Status: Kas Fisik Kurang"}
                </span>
                <span className="font-mono font-bold text-sm">
                  {selisih > 0 ? `+${formatRupiah(selisih)}` : formatRupiah(selisih)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Penutupan Shift
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Keterangan kondisi kas atau alasan bila ada selisih"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
                />
              </div>
            </div>
          )}

          {mode === "cash_movement" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMovementJenis("keluar")}
                  className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold transition ${
                    movementJenis === "keluar"
                      ? "border-amber-600 bg-amber-50 text-amber-900 ring-2 ring-amber-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <ArrowUpRight className="h-4 w-4" />
                  Kas Keluar (Biaya)
                </button>
                <button
                  type="button"
                  onClick={() => setMovementJenis("masuk")}
                  className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold transition ${
                    movementJenis === "masuk"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <ArrowDownLeft className="h-4 w-4" />
                  Kas Masuk (Tambah Modal)
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nominal (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400 text-sm">
                    Rp
                  </span>
                  <input
                    type="number"
                    required
                    value={movementNominal}
                    onChange={(e) => setMovementNominal(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2 text-sm font-bold text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan / Keperluan
                </label>
                <input
                  type="text"
                  required
                  value={movementKeterangan}
                  onChange={(e) => setMovementKeterangan(e.target.value)}
                  placeholder="Contoh: Beli bensin kurir, beli lakban cadangan"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
                />
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center gap-2 pt-2">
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
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition active:scale-[0.98] disabled:opacity-50"
            >
              {loading
                ? "Menyimpan..."
                : mode === "open"
                ? "Buka Shift Sekarang"
                : mode === "close"
                ? "Konfirmasi Tutup Shift"
                : "Simpan Mutasi Kas"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
