"use client";

import React, { useState } from "react";
import { X, AlertTriangle } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { voidTransactionAction } from "@/app/actions";

interface VoidModalProps {
  isOpen: boolean;
  transaction: {
    id: number;
    noTransaksi: string;
    totalAkhir: number;
    namaPelanggan?: string | null;
  } | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const VoidModal: React.FC<VoidModalProps> = ({
  isOpen,
  transaction,
  onClose,
  onSuccess,
}) => {
  const [alasanVoid, setAlasanVoid] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen || !transaction) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alasanVoid.trim()) {
      setErrorMsg("Alasan pembatalan (void) wajib diisi");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await voidTransactionAction(transaction.id, alasanVoid.trim());
      if (!res.success) throw new Error(res.error || "Gagal membatalkan transaksi");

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
        <div className="flex items-center justify-between border-b border-red-100 bg-red-50/70 px-5 py-4">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            <h3 className="font-bold text-red-900">Batalkan Transaksi (Void)</h3>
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
            <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200">
              {errorMsg}
            </div>
          )}

          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Nomor Transaksi:</span>
              <span className="font-mono font-bold text-slate-800">{transaction.noTransaksi}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Pelanggan:</span>
              <span className="font-medium text-slate-800">{transaction.namaPelanggan || "Umum"}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1.5">
              <span>Total Nilai Transaksi:</span>
              <span className="font-mono text-red-700">{formatRupiah(transaction.totalAkhir)}</span>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Pembatalan (void) akan mencatat log audit resmi dan secara otomatis{" "}
            <strong>mengembalikan stok barang fisik</strong> kembali ke saldo persediaan.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Alasan Pembatalan Transaksi <span className="text-red-500">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={alasanVoid}
              onChange={(e) => setAlasanVoid(e.target.value)}
              placeholder="Contoh: Salah input jumlah barang, pembeli membatalkan pesanan"
              className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:border-red-500 focus:ring-2 focus:ring-red-200 outline-hidden"
            ></textarea>
          </div>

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
              className="flex-1 rounded-xl bg-red-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-red-700 transition active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? "Membatalkan..." : "Konfirmasi Void Transaksi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
