"use client";

import React, { useRef } from "react";
import { Printer, X, CheckCircle, FileText } from "lucide-react";
import { formatRupiah, terbilang } from "@/lib/utils";
import type { CashLedgerItem } from "@/lib/services/cash-ledger-service";

interface CashSlipPrintProps {
  isOpen: boolean;
  item: CashLedgerItem | null;
  settings?: Record<string, string>;
  onClose: () => void;
}

export const CashSlipPrint: React.FC<CashSlipPrintProps> = ({
  isOpen,
  item,
  settings,
  onClose,
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  if (!isOpen || !item) return null;

  const handlePrint = () => {
    window.print();
  };

  const coopName = settings?.coop_name || "Koperasi Jasa Syariah Dinas Kesehatan Pidie";
  const coopAddress = settings?.coop_address || "Gedung Kantor Dinas Kesehatan Lt. 1";
  const coopPhone = settings?.coop_phone || "0812-3456-7890";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto print:static print:inset-auto print:p-0 print:bg-white print:backdrop-blur-none print:block print:w-auto">
      {/* Container Struk / Kuitansi */}
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-slate-200 print:static print:max-w-none print:shadow-none print:border-none print:w-auto print:bg-white">
        {/* Header Modal - Hidden when printing */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50 print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-800">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Bukti Pengambilan Uang Kas</h3>
              <p className="text-[11px] text-slate-500 font-mono">{item.noBukti}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Area */}
        <div ref={printRef} className="p-6 text-slate-800 bg-white" id="cash-slip-printable">
          {/* Header Kop */}
          <div className="text-center pb-4 border-b-2 border-slate-800">
            <h2 className="font-bold text-base tracking-wide text-slate-900 uppercase">
              {coopName}
            </h2>
            <p className="text-xs text-slate-600">{coopAddress}</p>
            <p className="text-[11px] text-slate-500">Telp / WA: {coopPhone}</p>
            <div className="mt-2 inline-block px-3 py-1 bg-slate-100 border border-slate-300 rounded font-bold text-xs uppercase tracking-wider text-slate-800">
              BUKTI PENGAMBILAN UANG KAS HASIL PENJUALAN
            </div>
          </div>

          {/* Metadata Transaksi */}
          <div className="grid grid-cols-2 text-xs py-3 border-b border-dashed border-slate-300 gap-y-1">
            <div>
              <span className="text-slate-500">No. Bukti:</span>{" "}
              <span className="font-mono font-bold text-slate-800">{item.noBukti}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-500">Tanggal:</span>{" "}
              <span className="font-mono text-slate-800">
                {new Date(item.tanggal).toLocaleString("id-ID", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
            </div>
            <div>
              <span className="text-slate-500">Kategori:</span>{" "}
              <span className="font-semibold text-slate-800 capitalize">
                {item.kategori.replace(/_/g, " ")}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500">Petugas Kasir:</span>{" "}
              <span className="font-semibold text-slate-800">{item.petugasNama}</span>
            </div>
          </div>

          {/* Rincian Penyerahan Uang */}
          <div className="my-4 space-y-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <span className="text-slate-500 block text-[11px] mb-0.5">Telah diserahkan kepada (Pengelola):</span>
              <span className="font-bold text-sm text-slate-900 block">{item.namaPengelola || "Pengelola Koperasi"}</span>
            </div>

            <div>
              <span className="text-slate-500 block text-[11px] mb-0.5">Jumlah Uang Cash:</span>
              <span className="font-mono font-extrabold text-xl text-rose-700 block">
                {formatRupiah(item.nominal)}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-[11px] mb-0.5">Terbilang:</span>
              <span className="font-medium italic text-slate-700 block bg-white px-2.5 py-1.5 rounded border border-slate-200 text-[11px]">
                &ldquo;{terbilang(item.nominal)}&rdquo;
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-[11px] mb-0.5">Untuk Keperluan / Keterangan:</span>
              <span className="font-medium text-slate-800 block bg-white px-2.5 py-1.5 rounded border border-slate-200 text-[11px]">
                {item.keterangan}
              </span>
            </div>

            {item.shiftId && (
              <div className="text-[10px] text-slate-500 pt-1">
                * Uang tunai diambil langsung dari laci kasir (Shift #{item.shiftId}).
              </div>
            )}
          </div>

          {/* Tanda Tangan */}
          <div className="grid grid-cols-2 text-center text-xs pt-4 gap-4 mt-6">
            <div>
              <p className="text-slate-500 text-[11px] mb-12">Yang Menyerahkan (Kasir),</p>
              <p className="font-bold text-slate-900 border-b border-slate-400 inline-block px-4 pb-0.5">
                ( {item.petugasNama} )
              </p>
            </div>
            <div>
              <p className="text-slate-500 text-[11px] mb-12">Yang Menerima (Pengelola),</p>
              <p className="font-bold text-slate-900 border-b border-slate-400 inline-block px-4 pb-0.5">
                ( {item.namaPengelola || "..........................."} )
              </p>
            </div>
          </div>

          {/* Footer Note */}
          <div className="text-center text-[10px] text-slate-400 pt-6 mt-4 border-t border-slate-200">
            Dicetak otomatis oleh Sistem POS Koperasi Jasa Syariah Dinas Kesehatan Pidie pada{" "}
            {new Date().toLocaleString("id-ID")}
          </div>
        </div>

        {/* Action Buttons - Hidden when printing */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white transition"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 shadow-xs transition"
          >
            <Printer className="w-4 h-4" />
            Cetak Bukti Penarikan
          </button>
        </div>
      </div>
    </div>
  );
};
