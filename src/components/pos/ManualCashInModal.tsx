"use client";

import React, { useState, useEffect } from "react";
import { X, ArrowUpCircle, AlertCircle, Banknote } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { recordManualCashInAction } from "@/app/actions";
import type { CashLedgerItem } from "@/lib/services/cash-ledger-service";

interface ManualCashInModalProps {
  isOpen: boolean;
  activeShiftId?: number | null;
  onClose: () => void;
  onSuccess: (newItem: CashLedgerItem) => void;
}

export const ManualCashInModal: React.FC<ManualCashInModalProps> = ({
  isOpen,
  activeShiftId,
  onClose,
  onSuccess,
}) => {
  const [nominal, setNominal] = useState("");
  const [sumber, setSumber] = useState("Pengurus / Bendahara Koperasi");
  const [keterangan, setKeterangan] = useState("Tambahan Modal Kas / Uang Kembalian");
  const [linkToShift, setLinkToShift] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNominal("");
      setSumber("Pengurus / Bendahara Koperasi");
      setKeterangan("Tambahan Modal Kas / Uang Kembalian");
      setLinkToShift(!!activeShiftId);
      setErrorMsg(null);
    }
  }, [isOpen, activeShiftId]);

  if (!isOpen) return null;

  const numericNominal = parseInt(nominal.replace(/\D/g, ""), 10) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (numericNominal <= 0) {
      setErrorMsg("Nominal kas masuk harus lebih dari Rp 0");
      return;
    }

    if (!sumber.trim()) {
      setErrorMsg("Sumber dana kas masuk wajib diisi");
      return;
    }

    if (!keterangan.trim()) {
      setErrorMsg("Keterangan kas masuk wajib diisi");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await recordManualCashInAction({
        nominal: numericNominal,
        sumber: sumber.trim(),
        keterangan: keterangan.trim(),
        linkToActiveShift: linkToShift && !!activeShiftId,
      });

      if (!res.success || !res.ledger) {
        throw new Error(res.error || "Gagal mencatat kas masuk");
      }

      onSuccess(res.ledger as unknown as CashLedgerItem);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan sistem");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-800">
              <ArrowUpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Catat Kas Masuk Manual</h3>
              <p className="text-[11px] text-slate-500">Penerimaan kas di luar transaksi POS</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Nominal Kas Masuk (Rp) *
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">
                Rp
              </span>
              <input
                type="text"
                required
                placeholder="0"
                value={numericNominal ? numericNominal.toLocaleString("id-ID") : ""}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  setNominal(val);
                }}
                className="w-full pl-11 pr-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-lg text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden transition"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Sumber Dana / Dari *
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Bendahara Koperasi / Pengurus"
              value={sumber}
              onChange={(e) => setSumber(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Keterangan / Keperluan *
            </label>
            <textarea
              rows={2}
              required
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              placeholder="Rincian keterangan kas masuk..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          {activeShiftId && (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={linkToShift}
                onChange={(e) => setLinkToShift(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <div className="text-[11px] text-slate-600">
                <span className="font-semibold text-slate-800 block">
                  Tambahkan ke laci kasir shift aktif saat ini (Shift #{activeShiftId})
                </span>
                Uang fisik masuk ke laci kasir kasir yang sedang buka.
              </div>
            </label>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading || numericNominal <= 0}
              className="px-5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-50 shadow-xs transition"
            >
              {loading ? "Menyimpan..." : "Simpan Kas Masuk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
