"use client";

import React, { useState, useEffect } from "react";
import {
  Banknote,
  QrCode,
  CreditCard,
  Layers,
  AlertCircle,
  Check,
  X,
  UserCheck,
  Building2,
  User,
  Calendar,
  RotateCcw,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { checkCreditLimitAction, checkoutAction } from "@/app/actions";
import type { ReceiptData } from "./ReceiptPrint";

interface CartItem {
  product: {
    id: number;
    sku: string;
    nama: string;
    satuan?: string;
    hargaJual: number;
    jenis: "barang" | "jasa";
  };
  jumlah: number;
  diskon?: number;
  subtotal: number;
  catatan?: string;
}

interface PosCheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  subtotal: number;
  members: Array<{ id: number; nip: string; nama: string; unitKerja: string | null; limitKasbon?: number }>;
  departments: Array<{ id: number; namaRuang: string; penanggungJawab: string; limitKasbon?: number }>;
  kasirName: string;
  settings?: Record<string, string>;
  onSuccess: (receipt: ReceiptData) => void;
}

function getLocalDateTimeString(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export const PosCheckoutModal: React.FC<PosCheckoutModalProps> = ({
  isOpen,
  onClose,
  cart,
  subtotal,
  members,
  departments,
  kasirName,
  settings,
  onSuccess,
}) => {
  const [customerType, setCustomerType] = useState<"umum" | "anggota" | "ruang_bidang">("umum");
  const [selectedMemberId, setSelectedMemberId] = useState<number | undefined>(undefined);
  const [selectedDeptId, setSelectedDeptId] = useState<number | undefined>(undefined);
  const [manualCustomerName, setManualCustomerName] = useState<string>("");

  const [paymentMethod, setPaymentMethod] = useState<"tunai" | "transfer" | "kasbon" | "split">("tunai");
  const [diskonTransaksi, setDiskonTransaksi] = useState<number>(0);
  
  // Tunai state
  const [uangDiterima, setUangDiterima] = useState<string>("");
  
  // Transfer state
  const [referensiTransfer, setReferensiTransfer] = useState<string>("");

  // Split state
  const [splitTunai, setSplitTunai] = useState<string>("");
  const [splitTransfer, setSplitTransfer] = useState<string>("");
  const [splitKasbon, setSplitKasbon] = useState<string>("");

  // Credit limit info
  const [creditInfo, setCreditInfo] = useState<{
    limit: number;
    totalUnpaid: number;
    remainingCredit: number;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Tanggal transaksi custom state
  const [isCustomDate, setIsCustomDate] = useState(false);
  const [transactionDate, setTransactionDate] = useState<string>(() => getLocalDateTimeString());

  const totalAkhir = Math.max(0, subtotal - diskonTransaksi);

  // Set default uang tunai ke nominal pas saat buka
  useEffect(() => {
    if (isOpen) {
      setUangDiterima(String(totalAkhir));
      setErrorMsg(null);
      setIsCustomDate(false);
      setTransactionDate(getLocalDateTimeString());
    }
  }, [isOpen, totalAkhir]);

  // Fetch limit kredit saat memilih anggota / ruang
  useEffect(() => {
    async function fetchLimit() {
      if (customerType === "anggota" && selectedMemberId) {
        const res = await checkCreditLimitAction("anggota", selectedMemberId);
        if (res.success && res.credit) {
          setCreditInfo(res.credit);
        }
      } else if (customerType === "ruang_bidang" && selectedDeptId) {
        const res = await checkCreditLimitAction("ruang_bidang", selectedDeptId);
        if (res.success && res.credit) {
          setCreditInfo(res.credit);
        }
      } else {
        setCreditInfo(null);
      }
    }
    fetchLimit();
  }, [customerType, selectedMemberId, selectedDeptId]);

  if (!isOpen) return null;

  const numericUangDiterima = parseInt(uangDiterima, 10) || 0;
  const kembalian = Math.max(0, numericUangDiterima - totalAkhir);

  // Preset pecahan uang cepat
  const quickCashPresets = [
    { label: "Uang Pas", value: totalAkhir },
    { label: "10.000", value: 10000 },
    { label: "20.000", value: 20000 },
    { label: "50.000", value: 50000 },
    { label: "100.000", value: 100000 },
  ];

  const handleProcessCheckout = async () => {
    setErrorMsg(null);
    setLoading(true);

    try {
      // Validasi pembeli kasbon
      if (paymentMethod === "kasbon" || (paymentMethod === "split" && parseInt(splitKasbon, 10) > 0)) {
        if (customerType === "umum") {
          throw new Error("Pembeli umum hanya dapat membayar tunai atau transfer (tidak boleh kasbon)");
        }
        if (customerType === "anggota" && !selectedMemberId) {
          throw new Error("Pilih nama anggota koperasi untuk kasbon");
        }
        if (customerType === "ruang_bidang" && !selectedDeptId) {
          throw new Error("Pilih ruang/bidang untuk kasbon");
        }
      }

      // Validasi uang tunai kurang
      if (paymentMethod === "tunai" && numericUangDiterima < totalAkhir) {
        throw new Error(
          `Uang diterima (${formatRupiah(numericUangDiterima)}) kurang dari total tagihan (${formatRupiah(totalAkhir)})`
        );
      }

      let paymentPayload = {
        metodeBayar: paymentMethod,
        uangDiterima: paymentMethod === "tunai" ? numericUangDiterima : undefined,
        nominalTunai: paymentMethod === "tunai" ? totalAkhir : undefined,
        nominalTransfer: paymentMethod === "transfer" ? totalAkhir : undefined,
        referensiTransfer: referensiTransfer || undefined,
        nominalKasbon: paymentMethod === "kasbon" ? totalAkhir : undefined,
      };

      if (paymentMethod === "split") {
        const t = parseInt(splitTunai, 10) || 0;
        const tr = parseInt(splitTransfer, 10) || 0;
        const k = parseInt(splitKasbon, 10) || 0;
        if (t + tr + k !== totalAkhir) {
          throw new Error("Total rincian split payment harus sama dengan total akhir tagihan");
        }
        paymentPayload = {
          metodeBayar: "split",
          nominalTunai: t,
          nominalTransfer: tr,
          referensiTransfer: referensiTransfer || undefined,
          nominalKasbon: k,
          uangDiterima: t,
        };
      }

      const finalWaktu = isCustomDate && transactionDate
        ? new Date(transactionDate).toISOString()
        : undefined;

      const res = await checkoutAction({
        kasirId: 0, // Server action membaca kasirId dari session cookie
        customerType,
        memberId: customerType === "anggota" ? selectedMemberId : undefined,
        departmentId: customerType === "ruang_bidang" ? selectedDeptId : undefined,
        namaPelanggan:
          customerType === "umum"
            ? manualCustomerName || "Pembeli Umum"
            : customerType === "anggota"
            ? members.find((m) => m.id === selectedMemberId)?.nama
            : departments.find((d) => d.id === selectedDeptId)?.namaRuang,
        diskonTransaksi,
        items: cart.map((c) => ({
          productId: c.product.id,
          jumlah: c.jumlah,
          diskon: c.diskon,
          catatan: c.catatan,
        })),
        payment: paymentPayload,
        waktuTransaksi: finalWaktu,
      });

      if (!res.success || !res.data) {
        throw new Error(res.error || "Gagal memproses transaksi");
      }

      // Format struk / faktur bukti transaksi
      const selectedMember = members.find((m) => m.id === selectedMemberId);
      const selectedDept = departments.find((d) => d.id === selectedDeptId);

      const targetDeptName =
        customerType === "ruang_bidang"
          ? selectedDept?.namaRuang
          : customerType === "anggota"
          ? selectedMember?.unitKerja || "Dinas Kesehatan"
          : undefined;

      const targetDeptPj =
        customerType === "ruang_bidang"
          ? selectedDept?.penanggungJawab
          : customerType === "anggota"
          ? selectedMember?.nama
          : undefined;

      const receiptData: ReceiptData = {
        noTransaksi: res.data.noTransaksi,
        waktu: res.data.transaction.waktu || (finalWaktu ? finalWaktu : new Date().toISOString()),
        kasirNama: kasirName,
        customerType,
        customerName:
          customerType === "umum"
            ? manualCustomerName || "Umum"
            : customerType === "anggota"
            ? selectedMember?.nama
            : selectedDept?.namaRuang,
        memberNip: selectedMember?.nip,
        departmentName: targetDeptName,
        departmentPj: targetDeptPj,
        keterangan:
          customerType === "ruang_bidang" || customerType === "anggota"
            ? `Kasbon operasional ${targetDeptName || "Bidang/Ruang"} Dinkes`
            : undefined,
        items: cart.map((c) => ({
          kodeItem: c.product.sku,
          namaProduk: c.product.nama,
          satuan: c.product.satuan,
          hargaJualSatuan: c.product.hargaJual,
          jumlah: c.jumlah,
          diskon: c.diskon,
          subtotal: c.subtotal,
          catatan: c.catatan,
        })),
        subtotal,
        diskonNominal: diskonTransaksi,
        totalAkhir,
        metodeBayar: paymentMethod,
        uangDiterima: paymentMethod === "tunai" ? numericUangDiterima : undefined,
        kembalian: res.data.kembalian,
        nominalKasbon: paymentMethod === "kasbon" ? totalAkhir : paymentPayload.nominalKasbon,
        settings,
      };

      onSuccess(receiptData);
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
          <div>
            <h3 className="text-lg font-bold text-slate-800">Pembayaran Kasir</h3>
            <p className="text-xs text-slate-500">Pilih tipe pelanggan dan selesaikan transaksi</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-50 p-3.5 text-xs text-red-700 border border-red-200">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Menu Atur Tanggal Transaksi */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 transition">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <Calendar className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-800">
                      Tanggal Transaksi
                    </span>
                    {isCustomDate && (
                      <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                        Manual
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {isCustomDate
                      ? new Date(transactionDate).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Waktu sekarang (otomatis)"}
                  </p>
                </div>
              </div>

              {!isCustomDate ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomDate(true);
                    setTransactionDate(getLocalDateTimeString());
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 hover:text-emerald-700 hover:border-emerald-300 transition"
                >
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  <span>Atur Tanggal</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomDate(false);
                    setTransactionDate(getLocalDateTimeString());
                  }}
                  className="flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 transition"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Sekarang</span>
                </button>
              )}
            </div>

            {isCustomDate && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 flex items-center gap-2">
                <input
                  type="datetime-local"
                  value={transactionDate}
                  onChange={(e) => setTransactionDate(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden font-medium"
                />
                <button
                  type="button"
                  onClick={() => setTransactionDate(getLocalDateTimeString())}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition whitespace-nowrap"
                  title="Gunakan jam saat ini"
                >
                  Sekarang
                </button>
              </div>
            )}
          </div>

          {/* 1. Tipe Pelanggan */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Tipe Pelanggan
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setCustomerType("umum");
                  if (paymentMethod === "kasbon") setPaymentMethod("tunai");
                }}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 border text-xs font-medium transition ${
                  customerType === "umum"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 font-semibold"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <User className="h-4 w-4" />
                Umum (Tunai/QRIS)
              </button>

              <button
                type="button"
                onClick={() => setCustomerType("anggota")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 border text-xs font-medium transition ${
                  customerType === "anggota"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 font-semibold"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <UserCheck className="h-4 w-4" />
                Anggota Pegawai
              </button>

              <button
                type="button"
                onClick={() => setCustomerType("ruang_bidang")}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 border text-xs font-medium transition ${
                  customerType === "ruang_bidang"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/20 font-semibold"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Building2 className="h-4 w-4" />
                Ruang / Bidang
              </button>
            </div>

            {/* Sub-form input pelanggan */}
            <div className="mt-3">
              {customerType === "umum" && (
                <input
                  type="text"
                  placeholder="Nama Pelanggan (opsional)"
                  value={manualCustomerName}
                  onChange={(e) => setManualCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
                />
              )}

              {customerType === "anggota" && (
                <div className="space-y-2">
                  <select
                    value={selectedMemberId || ""}
                    onChange={(e) => setSelectedMemberId(Number(e.target.value) || undefined)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden bg-white"
                  >
                    <option value="">-- Pilih Anggota Pegawai Dinkes --</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.nama} (NIP: {m.nip}) - {m.unitKerja || "Dinkes"}
                      </option>
                    ))}
                  </select>

                  {creditInfo && (
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 text-xs border border-slate-200">
                      <span className="text-slate-600">Total Kasbon Belum Lunas:</span>
                      <span className="font-semibold text-slate-800 font-mono">
                        {formatRupiah(creditInfo.totalUnpaid)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {customerType === "ruang_bidang" && (
                <div className="space-y-2">
                  <select
                    value={selectedDeptId || ""}
                    onChange={(e) => setSelectedDeptId(Number(e.target.value) || undefined)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden bg-white"
                  >
                    <option value="">-- Pilih Ruang / Bidang --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.namaRuang} (PJ: {d.penanggungJawab})
                      </option>
                    ))}
                  </select>

                  {creditInfo && (
                    <div className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 text-xs border border-slate-200">
                      <span className="text-slate-600">Total Kasbon Belum Lunas:</span>
                      <span className="font-semibold text-slate-800 font-mono">
                        {formatRupiah(creditInfo.totalUnpaid)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 2. Metode Pembayaran */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod("tunai")}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs gap-1.5 transition ${
                  paymentMethod === "tunai"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Banknote className="h-5 w-5" />
                Tunai
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("transfer")}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs gap-1.5 transition ${
                  paymentMethod === "transfer"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <QrCode className="h-5 w-5" />
                Transfer/QRIS
              </button>

              <button
                type="button"
                disabled={customerType === "umum"}
                onClick={() => setPaymentMethod("kasbon")}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs gap-1.5 transition ${
                  customerType === "umum"
                    ? "opacity-40 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400"
                    : paymentMethod === "kasbon"
                    ? "border-amber-600 bg-amber-50 text-amber-900 font-semibold ring-2 ring-amber-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <CreditCard className="h-5 w-5" />
                Kasbon
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("split")}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs gap-1.5 transition ${
                  paymentMethod === "split"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800 font-semibold ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Layers className="h-5 w-5" />
                Campuran
              </button>
            </div>
          </div>

          {/* 3. Detail Input Sesuai Metode */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            {paymentMethod === "tunai" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">Nominal Uang Tunai Diterima:</span>
                  <span className="text-xs text-slate-500">Tagihan: {formatRupiah(totalAkhir)}</span>
                </div>

                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    value={uangDiterima}
                    onChange={(e) => setUangDiterima(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-base font-bold text-slate-800 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden font-mono"
                  />
                </div>

                {/* Tombol Pecahan Cepat */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {quickCashPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setUangDiterima(String(preset.value))}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 transition"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Kembalian Preview */}
                <div className="flex items-center justify-between rounded-xl bg-white p-3 border border-slate-200 mt-2">
                  <span className="text-xs text-slate-600">Kembalian:</span>
                  <span
                    className={`font-mono text-base font-bold ${
                      kembalian > 0 ? "text-emerald-700" : "text-slate-800"
                    }`}
                  >
                    {formatRupiah(kembalian)}
                  </span>
                </div>
              </div>
            )}

            {paymentMethod === "transfer" && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Nomor Referensi / Catatan Transfer Bank / QRIS:
                </label>
                <input
                  type="text"
                  placeholder="Contoh: QRIS-098273 atau Bank BCA"
                  value={referensiTransfer}
                  onChange={(e) => setReferensiTransfer(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
                />
                <p className="text-[11px] text-slate-500">
                  Pastikan pembayaran transfer/QRIS telah diverifikasi sebelum menyelesaikan transaksi.
                </p>
              </div>
            )}

            {paymentMethod === "kasbon" && (
              <div className="space-y-2">
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
                  <p className="font-semibold">Perhatian Kasbon:</p>
                  <p className="mt-0.5">
                    Total tagihan <span className="font-bold">{formatRupiah(totalAkhir)}</span> akan dicatat sebagai
                    piutang atas nama {customerType === "anggota" ? "anggota" : "ruang/bidang"} bersangkutan.
                  </p>
                </div>
              </div>
            )}

            {paymentMethod === "split" && (
              <div className="space-y-2.5 text-xs">
                <p className="font-medium text-slate-700">Masukkan pembagian nominal bayar:</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Porsi Tunai (Rp)</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={splitTunai}
                      onChange={(e) => setSplitTunai(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Porsi Transfer (Rp)</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={splitTransfer}
                      onChange={(e) => setSplitTransfer(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">Porsi Kasbon (Rp)</label>
                    <input
                      type="number"
                      placeholder="0"
                      value={splitKasbon}
                      disabled={customerType === "umum"}
                      onChange={(e) => setSplitKasbon(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 p-2 text-xs font-mono disabled:bg-slate-100"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 4. Total Ringkasan Pembayaran */}
          <div className="rounded-2xl bg-slate-900 text-white p-4 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-400">
              <span>Subtotal ({cart.length} item):</span>
              <span className="font-mono">{formatRupiah(subtotal)}</span>
            </div>
            {diskonTransaksi > 0 && (
              <div className="flex justify-between text-xs text-emerald-400">
                <span>Diskon Transaksi:</span>
                <span className="font-mono">-{formatRupiah(diskonTransaksi)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold pt-1.5 border-t border-slate-800 text-white">
              <span>Total yang Harus Dibayar:</span>
              <span className="font-mono text-emerald-400 text-lg">{formatRupiah(totalAkhir)}</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-3 border-t border-slate-100 bg-white px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleProcessCheckout}
            disabled={loading}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? "Memproses..." : "Selesaikan Transaksi"}
          </button>
        </div>
      </div>
    </div>
  );
};
