"use client";

import React, { useState, useEffect } from "react";
import { X, ArrowDownCircle, AlertCircle, Banknote, UserCheck } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { recordCashWithdrawalAction } from "@/app/actions";
import type { CashLedgerItem } from "@/lib/services/cash-ledger-service";

interface CashWithdrawalModalProps {
  isOpen: boolean;
  activeShiftId?: number | null;
  saldoKasTersedia?: number;
  onClose: () => void;
  onSuccess: (newItem: CashLedgerItem) => void;
}

export const CashWithdrawalModal: React.FC<CashWithdrawalModalProps> = ({
  isOpen,
  activeShiftId,
  saldoKasTersedia = 0,
  onClose,
  onSuccess,
}) => {
  const [nominal, setNominal] = useState("");
  const [namaPengelola, setNamaPengelola] = useState("");
  const [presetPengelola, setPresetPengelola] = useState("");
  const [keterangan, setKeterangan] = useState("Setoran Kas Hasil Penjualan ke Bank Koperasi");
  const [linkToShift, setLinkToShift] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNominal("");
      setNamaPengelola("");
      setPresetPengelola("");
      setKeterangan("Setoran Kas Hasil Penjualan ke Rekening Bank Koperasi");
      setLinkToShift(!!activeShiftId);
      setErrorMsg(null);
    }
  }, [isOpen, activeShiftId]);

  if (!isOpen) return null;

  const numericNominal = parseInt(nominal.replace(/\D/g, ""), 10) || 0;

  const handlePresetPengelolaChange = (val: string) => {
    setPresetPengelola(val);
    if (val !== "lainnya") {
      setNamaPengelola(val);
    } else {
      setNamaPengelola("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (numericNominal <= 0) {
      setErrorMsg("Nominal penarikan cash harus lebih dari Rp 0");
      return;
    }

    const finalNama = namaPengelola.trim();
    if (!finalNama) {
      setErrorMsg("Nama pengelola / penerima uang cash wajib diisi");
      return;
    }

    if (!keterangan.trim()) {
      setErrorMsg("Keterangan keperluan pengambilan uang cash wajib diisi");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await recordCashWithdrawalAction({
        nominal: numericNominal,
        namaPengelola: finalNama,
        keterangan: keterangan.trim(),
        linkToActiveShift: linkToShift && !!activeShiftId,
      });

      if (!res.success || !res.ledger) {
        throw new Error(res.error || "Gagal mencatat pengambilan uang kas");
      }

      onSuccess(res.ledger as unknown as CashLedgerItem);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan sistem");
    } finally {
      setLoading(false);
    }
  };

  const quickNominals = [
    { label: "100.000", value: 100000 },
    { label: "250.000", value: 250000 },
    { label: "500.000", value: 500000 },
    { label: "1.000.000", value: 1000000 },
    { label: "2.000.000", value: 2000000 },
    ...(saldoKasTersedia > 0 ? [{ label: "Semua Saldo Kas", value: saldoKasTersedia }] : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        {/* Header Modal */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
              <ArrowDownCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">
                Catat Pengambilan Uang Cash
              </h3>
              <p className="text-[11px] text-slate-500">
                Pencatatan penarikan uang hasil penjualan oleh pengelola
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Info Saldo Kas Tersedia */}
          {saldoKasTersedia > 0 && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
              <div className="flex items-center gap-1.5">
                <Banknote className="w-4 h-4 text-emerald-700" />
                <span>Estimasi Saldo Kas Koperasi:</span>
              </div>
              <span className="font-mono font-bold text-emerald-800 text-sm">
                {formatRupiah(saldoKasTersedia)}
              </span>
            </div>
          )}

          {/* 1. Nominal Pengambilan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Nominal Pengambilan Cash (Rp) *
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
                className="w-full pl-11 pr-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-lg text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-200 outline-hidden transition"
              />
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickNominals.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setNominal(String(item.value))}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Pengelola / Penerima Uang */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Nama Pengelola / Penerima Uang *
            </label>
            <div className="space-y-2">
              <select
                value={presetPengelola}
                onChange={(e) => handlePresetPengelolaChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white text-slate-800 focus:border-rose-500 focus:ring-2 focus:ring-rose-200 outline-hidden"
              >
                <option value="">-- Pilih Jabatan Pengelola / Penerima --</option>
                <option value="Bendahara Koperasi (Ibu Siti)">Bendahara Koperasi (Ibu Siti)</option>
                <option value="Ketua Koperasi (Pak Budi)">Ketua Koperasi (Pak Budi)</option>
                <option value="Sekretaris Koperasi">Sekretaris Koperasi</option>
                <option value="Pengurus Koperasi">Pengurus Koperasi</option>
                <option value="lainnya">Lainnya (Ketik Nama Manual)</option>
              </select>

              {(presetPengelola === "lainnya" || !presetPengelola) && (
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bu Siti (Bendahara Koperasi)"
                  value={namaPengelola}
                  onChange={(e) => setNamaPengelola(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-200 outline-hidden"
                />
              )}
            </div>
          </div>

          {/* 3. Keperluan / Keterangan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Keperluan / Catatan Pengambilan *
            </label>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Setoran Kas Hasil Penjualan ke Bank Koperasi",
                  "Penyimpanan ke Brankas Pengurus",
                  "Biaya Operasional Koperasi",
                ].map((txt) => (
                  <button
                    key={txt}
                    type="button"
                    onClick={() => setKeterangan(txt)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border transition ${
                      keterangan === txt
                        ? "bg-rose-50 border-rose-300 text-rose-800 font-semibold"
                        : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {txt}
                  </button>
                ))}
              </div>
              <textarea
                rows={2}
                required
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Rincian keterangan pengambilan..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:border-rose-500 focus:ring-2 focus:ring-rose-200 outline-hidden"
              />
            </div>
          </div>

          {/* 4. Sinkronisasi Shift Kasir */}
          {activeShiftId ? (
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={linkToShift}
                onChange={(e) => setLinkToShift(e.target.checked)}
                className="mt-0.5 rounded text-rose-600 focus:ring-rose-500"
              />
              <div className="text-[11px] text-slate-600">
                <span className="font-semibold text-slate-800 block">
                  Kurangi dari laci kasir shift aktif saat ini (Shift #{activeShiftId})
                </span>
                Uang diambil langsung dari laci kasir kasir yang sedang buka sehingga penghitungan selisih kas fisik tetap akurat saat tutup shift.
              </div>
            </label>
          ) : (
            <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
              * Tidak ada shift kasir yang sedang buka. Pengambilan akan dicatat pada Buku Kas Koperasi umum.
            </div>
          )}

          {/* Buttons */}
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
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50 shadow-xs transition"
            >
              {loading ? "Menyimpan..." : "Simpan & Konfirmasi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
