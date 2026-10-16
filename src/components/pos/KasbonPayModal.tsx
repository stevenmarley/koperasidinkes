"use client";

import React, { useState } from "react";
import { X, CreditCard, AlertCircle } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { payReceivableAction } from "@/app/actions";

interface KasbonPayModalProps {
  isOpen: boolean;
  receivable: {
    id: number;
    noTransaksi: string;
    borrowerType: "anggota" | "ruang_bidang";
    memberNama?: string | null;
    memberNip?: string | null;
    departmentNama?: string | null;
    totalPiutang: number;
    totalTerbayar: number;
    sisaPiutang: number;
  } | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const KasbonPayModal: React.FC<KasbonPayModalProps> = ({
  isOpen,
  receivable,
  onClose,
  onSuccess,
}) => {
  const [nominalBayar, setNominalBayar] = useState<string>("");
  const [metodeBayar, setMetodeBayar] = useState<"tunai" | "transfer">("tunai");
  const [referensiTransfer, setReferensiTransfer] = useState<string>("");
  const [catatan, setCatatan] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Set default nominal bayar saat buka ke sisa piutang (lunas)
  React.useEffect(() => {
    if (receivable) {
      setNominalBayar(String(receivable.sisaPiutang));
      setErrorMsg(null);
    }
  }, [receivable]);

  if (!isOpen || !receivable) return null;

  const numNominal = parseInt(nominalBayar, 10) || 0;
  const sisaSetelahBayar = Math.max(0, receivable.sisaPiutang - numNominal);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      if (numNominal <= 0) throw new Error("Nominal pembayaran harus lebih dari 0");
      if (numNominal > receivable.sisaPiutang) {
        throw new Error("Nominal pembayaran melebihi sisa piutang yang harus dibayar");
      }

      const res = await payReceivableAction(
        receivable.id,
        numNominal,
        metodeBayar,
        referensiTransfer || undefined,
        catatan || undefined
      );

      if (!res.success) throw new Error(res.error || "Gagal memproses pembayaran");

      onSuccess();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setLoading(false);
    }
  };

  const borrowerTitle =
    receivable.borrowerType === "anggota"
      ? `${receivable.memberNama} (NIP: ${receivable.memberNip})`
      : `${receivable.departmentNama} (Ruang/Bidang)`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="relative flex flex-col w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800">Pelunasan Kasbon</h3>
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

          {/* Rincian Peminjam & Piutang */}
          <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">Peminjam:</span>
              <span className="font-semibold text-slate-800 text-right truncate max-w-[200px]">
                {borrowerTitle}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">No. Transaksi:</span>
              <span className="font-mono text-slate-700">{receivable.noTransaksi}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Kasbon Awal:</span>
              <span className="font-mono">{formatRupiah(receivable.totalPiutang)}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1.5">
              <span>Sisa Tagihan Saat Ini:</span>
              <span className="font-mono text-amber-700 text-sm">{formatRupiah(receivable.sisaPiutang)}</span>
            </div>
          </div>

          {/* Metode Bayar */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Metode Pelunasan</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMetodeBayar("tunai")}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                  metodeBayar === "tunai"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                Tunai (Kas Masuk)
              </button>
              <button
                type="button"
                onClick={() => setMetodeBayar("transfer")}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold transition ${
                  metodeBayar === "transfer"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                Transfer / QRIS
              </button>
            </div>
          </div>

          {/* Nominal Bayar */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Nominal yang Dibayarkan (Rp)</label>
              <button
                type="button"
                onClick={() => setNominalBayar(String(receivable.sisaPiutang))}
                className="text-[11px] font-semibold text-emerald-600 hover:underline"
              >
                Bayar Lunas
              </button>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-semibold text-slate-400 text-sm">
                Rp
              </span>
              <input
                type="number"
                required
                value={nominalBayar}
                onChange={(e) => setNominalBayar(e.target.value)}
                placeholder="0"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-base font-bold text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden font-mono"
              />
            </div>
          </div>

          {metodeBayar === "transfer" && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Referensi / Bukti Transfer
              </label>
              <input
                type="text"
                placeholder="Contoh: Transfer Bank Jatim / BCA"
                value={referensiTransfer}
                onChange={(e) => setReferensiTransfer(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
              />
            </div>
          )}

          {/* Preview Sisa Piutang */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3 border border-slate-200 text-xs">
            <span className="text-slate-600">Sisa Piutang Setelah Bayar:</span>
            <span className="font-mono font-bold text-slate-800">
              {formatRupiah(sisaSetelahBayar)} {sisaSetelahBayar === 0 ? "(Lunas 🎉)" : ""}
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Tambahan (Opsional)</label>
            <input
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Cicilan kasbon ke-1"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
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
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 transition active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? "Memproses..." : "Konfirmasi Pembayaran"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
