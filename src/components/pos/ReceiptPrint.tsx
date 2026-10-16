"use client";

import React, { useState } from "react";
import { Printer, X, CheckCircle2, FileText, Receipt, Building2 } from "lucide-react";
import {
  formatRupiah,
  formatAccountingNumber,
  formatInvoiceQty,
  formatInvoiceDateTime,
} from "@/lib/utils";
import { KOPERASI_LOGO_BASE64 } from "@/lib/logo";

export interface ReceiptItem {
  kodeItem?: string;
  namaProduk: string;
  satuan?: string;
  hargaJualSatuan: number;
  jumlah: number;
  diskon?: number;
  subtotal: number;
  catatan?: string;
}

export interface ReceiptData {
  noTransaksi: string;
  waktu: string;
  kasirNama: string;
  customerType: "umum" | "anggota" | "ruang_bidang";
  customerName?: string;
  memberNip?: string;
  departmentName?: string;
  departmentPj?: string;
  keterangan?: string;
  items: ReceiptItem[];
  subtotal: number;
  diskonNominal: number;
  totalAkhir: number;
  metodeBayar: string;
  uangDiterima?: number;
  kembalian?: number;
  nominalKasbon?: number;
  settings?: {
    coop_name?: string;
    coop_address?: string;
    coop_phone?: string;
    receipt_footer?: string;
    printer_width?: string;
  };
}

interface ReceiptPrintProps {
  receipt: ReceiptData;
  onClose: () => void;
  initialMode?: "invoice" | "struk";
  members?: Array<{ id: number; nip: string; nama: string; unitKerja: string | null }>;
  departments?: Array<{ id: number; namaRuang: string; penanggungJawab: string }>;
}

export const ReceiptPrint: React.FC<ReceiptPrintProps> = ({
  receipt,
  onClose,
  initialMode,
  members,
  departments,
}) => {
  // Untuk jenis kasbon ruang / bidang / seksi tim, default otomatis Faktur Penjualan (Invoice)
  const isRuangBidang =
    receipt.customerType === "ruang_bidang" ||
    (receipt.nominalKasbon !== undefined &&
      receipt.nominalKasbon > 0 &&
      Boolean(receipt.departmentName));

  const [viewMode, setViewMode] = useState<"invoice" | "struk">(
    initialMode || (isRuangBidang ? "invoice" : "struk")
  );

  const is58mm = (receipt.settings?.printer_width || "58mm") === "58mm";

  // Cetak Dokumen Faktur Penjualan (A4 Standard Format sesuai contoh gambar)
  const handlePrintInvoice = () => {
    let iframe = document.getElementById("invoice-print-frame") as HTMLIFrameElement | null;
    if (iframe) {
      iframe.remove();
    }

    iframe = document.createElement("iframe");
    iframe.id = "invoice-print-frame";
    iframe.style.position = "fixed";
    iframe.style.left = "-9999px";
    iframe.style.top = "-9999px";
    iframe.style.width = "210mm";
    iframe.style.height = "297mm";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    const coopName = receipt.settings?.coop_name || "Koperasi Jasa Syariah Dinas Kesehatan Pidie";
    const formattedDate = formatInvoiceDateTime(receipt.waktu);

    const itemsHtml = receipt.items
      .map((item, idx) => {
        const itemCode = item.kodeItem || `ITM-${String(idx + 1).padStart(3, "0")}`;
        const unit = (item.satuan || "PCS").toUpperCase();
        return `
        <tr>
          <td class="text-center">${idx + 1}</td>
          <td class="text-left font-mono">${itemCode}</td>
          <td class="text-left">
            <div>${item.namaProduk}</div>
            ${item.catatan ? `<div class="item-note">Note: ${item.catatan}</div>` : ""}
          </td>
          <td class="text-right font-mono">${formatInvoiceQty(item.jumlah)}</td>
          <td class="text-center">${unit}</td>
          <td class="text-right font-mono">${formatAccountingNumber(item.hargaJualSatuan)}</td>
          <td class="text-right font-mono">${formatAccountingNumber(item.subtotal)}</td>
        </tr>`;
      })
      .join("");

    // Minimal rows agar proporsi tabel faktur tetap bagus
    const emptyRowsCount = Math.max(0, 6 - receipt.items.length);
    let emptyRowsHtml = "";
    for (let i = 0; i < emptyRowsCount; i++) {
      emptyRowsHtml += `
      <tr class="empty-row">
        <td class="text-center">&nbsp;</td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
        <td></td>
      </tr>`;
    }

    const discountHtml =
      receipt.diskonNominal > 0
        ? `
      <div class="summary-row">
        <span>Diskon</span>
        <span>:</span>
        <span class="summary-val">-${formatAccountingNumber(receipt.diskonNominal)}</span>
      </div>`
        : "";

    const kasbonHtml =
      receipt.nominalKasbon !== undefined && receipt.nominalKasbon > 0
        ? `
      <div class="summary-row font-semibold">
        <span>Total Kasbon</span>
        <span>:</span>
        <span class="summary-val">${formatAccountingNumber(receipt.nominalKasbon)}</span>
      </div>`
        : "";

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>&nbsp;</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0 !important;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff;
      color: #0f172a;
      font-family: Arial, "Helvetica Neue", Helvetica, sans-serif;
      font-size: 11px;
      line-height: 1.35;
      -webkit-font-smoothing: antialiased;
    }
    .invoice-wrapper {
      width: 100%;
      max-width: 200mm;
      margin: 0 auto;
      padding: 10mm 12mm;
      background: #ffffff;
    }
    .invoice-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 14px;
      gap: 16px;
      width: 100%;
    }
    .header-boxes {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      flex-shrink: 0;
    }
    .box-logo {
      width: 54px;
      height: 54px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      margin-top: 3px;
    }
    .invoice-logo {
      width: 52px;
      height: 52px;
      object-fit: contain;
      border-radius: 50%;
    }
    .box-dari {
      width: 160px;
      min-height: 62px;
      border: 1px solid #7092be;
      padding: 5px 8px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      flex-shrink: 0;
      background: #ffffff;
      box-sizing: border-box;
    }
    .box-kepada {
      width: 195px;
      min-height: 62px;
      border: 1px solid #7092be;
      padding: 5px 8px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      flex-shrink: 0;
      background: #ffffff;
      box-sizing: border-box;
    }
    .box-title {
      font-size: 9.5px;
      font-weight: 600;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.025em;
      margin-bottom: 2px;
    }
    .box-name {
      font-size: 11px;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.25;
      word-break: break-word;
    }
    .box-sub {
      font-size: 9.5px;
      color: #475569;
      margin-top: 3px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-style: italic;
    }
    .invoice-meta-block {
      text-align: right;
      flex-shrink: 0;
      min-width: 260px;
      margin-left: auto;
    }
    .invoice-main-title {
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: 0.04em;
      margin: 0 0 5px 0;
      text-transform: uppercase;
      white-space: nowrap !important;
      text-align: right;
    }
    .meta-table {
      font-size: 10.5px;
      margin-left: auto;
      border-collapse: collapse;
      text-align: left;
      white-space: nowrap !important;
    }
    .meta-table td {
      padding: 1.5px 0;
      vertical-align: middle;
      white-space: nowrap !important;
    }
    .meta-label {
      color: #334155;
      font-weight: 500;
      white-space: nowrap !important;
      width: 78px;
      padding-right: 2px;
    }
    .meta-sep {
      width: 8px;
      text-align: center;
      color: #64748b;
      white-space: nowrap !important;
      padding: 0 2px;
    }
    .meta-val {
      color: #0f172a;
      font-weight: 600;
      white-space: nowrap !important;
      text-align: left;
      padding-left: 4px;
    }
    .invoice-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #7092be;
      font-size: 11px;
    }
    .invoice-table th {
      background-color: #d9e8fb !important;
      color: #0f172a;
      font-weight: bold;
      padding: 5px 6px;
      border: 1px solid #7092be;
      text-align: left;
      font-size: 11px;
    }
    .invoice-table td {
      padding: 4px 6px;
      border-left: 1px solid #7092be;
      border-right: 1px solid #7092be;
      border-top: none;
      border-bottom: none;
      color: #1e293b;
      vertical-align: middle;
    }
    .empty-row td {
      height: 20px;
    }
    .text-center { text-align: center; }
    .text-left { text-align: left; }
    .text-right { text-align: right; }
    .font-mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .item-note {
      font-size: 9.5px;
      color: #64748b;
      font-style: italic;
    }
    .invoice-footer-container {
      display: flex;
      border-left: 1px solid #7092be;
      border-right: 1px solid #7092be;
      border-bottom: 1px solid #7092be;
      border-top: 1px solid #7092be;
    }
    .footer-left {
      width: 63%;
      border-right: 1px solid #7092be;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .footer-right {
      width: 37%;
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
    }
    .keterangan-line {
      font-size: 10.5px;
      color: #1e293b;
      min-height: 20px;
    }
    .signatures-section {
      display: flex;
      justify-content: space-around;
      margin-top: 15px;
      text-align: center;
      font-size: 10.5px;
    }
    .sig-column {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      min-width: 140px;
    }
    .sig-space {
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .sig-label-bottom {
      border-top: 1px solid #94a3b8;
      padding-top: 3px;
      width: 100%;
      font-weight: 600;
      color: #0f172a;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      margin-bottom: 3px;
      align-items: center;
    }
    .summary-val {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-weight: 600;
      min-width: 90px;
      text-align: right;
    }
    .summary-total {
      border-top: 1px solid #7092be;
      padding-top: 4px;
      margin-top: 4px;
      font-size: 12.5px;
      font-weight: bold;
      color: #0f172a;
    }
  </style>
</head>
<body>
  <div class="invoice-wrapper">
    <!-- Header Section -->
    <div class="invoice-header">
      <div class="header-boxes">
        <div class="box-logo">
          <img src="${KOPERASI_LOGO_BASE64}" alt="Logo Koperasi" class="invoice-logo" />
        </div>
        <div class="box-dari">
          <div class="box-title">Dari</div>
          <div class="box-name">${coopName}</div>
        </div>
        <div class="box-kepada">
          <div class="box-title">Kepada:</div>
          <div class="box-name">${targetDept}</div>
          ${targetPj ? `<div class="box-sub">${targetPj}</div>` : ""}
        </div>
      </div>

      <div class="invoice-meta-block">
        <h1 class="invoice-main-title">FAKTUR PENJUALAN</h1>
        <table class="meta-table">
          <tr>
            <td class="meta-label">No Transaksi</td>
            <td class="meta-sep">:</td>
            <td class="meta-val font-mono">${receipt.noTransaksi}</td>
          </tr>
          <tr>
            <td class="meta-label">Tanggal</td>
            <td class="meta-sep">:</td>
            <td class="meta-val">${formattedDate}</td>
          </tr>
          <tr>
            <td class="meta-label">Dept.</td>
            <td class="meta-sep">:</td>
            <td class="meta-val">${targetDept}</td>
          </tr>
          <tr>
            <td class="meta-label">Kode Sales</td>
            <td class="meta-sep">:</td>
            <td class="meta-val">${receipt.kasirNama || "-"}</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Items Table -->
    <table class="invoice-table">
      <thead>
        <tr>
          <th style="width: 5%; text-align: center;">No.</th>
          <th style="width: 15%; text-align: left;">Kode Item</th>
          <th style="width: 36%; text-align: left;">Nama Item</th>
          <th style="width: 8%; text-align: right;">Jumlah</th>
          <th style="width: 9%; text-align: center;">Satuan</th>
          <th style="width: 13%; text-align: right;">Harga</th>
          <th style="width: 14%; text-align: right;">Total</th>
        </tr>
      </thead>
      <tbody>
        ${itemsHtml}
        ${emptyRowsHtml}
      </tbody>
    </table>

    <!-- Footer Section -->
    <div class="invoice-footer-container">
      <div class="footer-left">
        <div class="keterangan-line">
          <strong>Keterangan :</strong> ${receipt.keterangan ||
      (receipt.customerType === "ruang_bidang"
        ? `Kasbon tagihan internal ${targetDept}`
        : "Transaksi Penjualan Koperasi")
      }
        </div>

        <div class="signatures-section">
          <div class="sig-column">
            <div>&nbsp;</div>
            <div class="sig-space"></div>
            <div class="sig-label-bottom">${coopName}</div>
          </div>

          <div class="sig-column">
            <div>Penerima</div>
            <div class="sig-space"></div>
            <div class="sig-label-bottom">${targetDept}</div>
          </div>
        </div>
      </div>

      <div class="footer-right">
        <div class="summary-row">
          <span>Sub Total</span>
          <span>:</span>
          <span class="summary-val">${formatAccountingNumber(receipt.subtotal)}</span>
        </div>
        ${discountHtml}
        ${kasbonHtml}
        <div class="summary-row summary-total">
          <span>Total</span>
          <span>:</span>
          <span class="summary-val">${formatAccountingNumber(receipt.totalAkhir)}</span>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe?.contentWindow?.focus();
      iframe?.contentWindow?.print();
      setTimeout(() => {
        iframe?.remove();
      }, 2000);
    }, 250);
  };

  // Cetak Thermal Roll Struk 58mm / 80mm
  const handlePrintThermal = () => {
    const el = document.getElementById("thermal-receipt-print-area");
    if (!el) {
      window.print();
      return;
    }

    let iframe = document.getElementById("receipt-print-frame") as HTMLIFrameElement | null;
    if (iframe) {
      iframe.remove();
    }

    iframe = document.createElement("iframe");
    iframe.id = "receipt-print-frame";
    iframe.style.position = "fixed";
    iframe.style.left = "-9999px";
    iframe.style.top = "-9999px";
    iframe.style.width = is58mm ? "320px" : "420px";
    iframe.style.height = "100vh";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    const receiptHtml = el.innerHTML;
    const paperWidth = is58mm ? "58mm" : "80mm";
    const containerWidth = is58mm ? "280px" : "360px";

    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>&nbsp;</title>
  <style>
    @page {
      size: ${paperWidth} auto;
      margin: 0;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      -webkit-font-smoothing: antialiased;
    }
    body {
      display: flex;
      justify-content: center;
      padding: 0;
      margin: 0;
      background: #ffffff;
    }
    .receipt-print-container {
      width: ${containerWidth};
      max-width: 100%;
      margin: 0 auto;
      padding: 16px;
      background: #ffffff;
      color: #1e293b;
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 12px;
      line-height: 1.6;
    }
    .font-bold { font-weight: 700; }
    .font-semibold { font-weight: 600; }
    .font-medium { font-weight: 500; }
    .text-sm { font-size: 14px; }
    .text-xs { font-size: 12px; }
    .text-\\[11px\\] { font-size: 11px; }
    .text-\\[10px\\] { font-size: 10px; }
    .text-\\[9px\\] { font-size: 9px; }
    .uppercase { text-transform: uppercase; }
    .italic { font-style: italic; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .whitespace-pre-line { white-space: pre-line; }
    .mt-0\\.5 { margin-top: 2px; }
    .mt-1 { margin-top: 4px; }
    .my-2 { margin-top: 8px; margin-bottom: 8px; }
    .my-3 { margin-top: 12px; margin-bottom: 12px; }
    .pb-3 { padding-bottom: 12px; }
    .pt-1 { padding-top: 4px; }
    .p-1 { padding: 4px; }
    .pl-1 { padding-left: 4px; }
    .rounded { border-radius: 4px; }
    .text-slate-900 { color: #0f172a; }
    .text-slate-800 { color: #1e293b; }
    .text-slate-600 { color: #475569; }
    .text-slate-500 { color: #64748b; }
    .text-slate-400 { color: #94a3b8; }
    .text-emerald-700 { color: #047857; }
    .text-amber-900 { color: #78350f; }
    .bg-amber-50\\/50 { background-color: rgba(254, 243, 199, 0.5); }
    .border-b { border-bottom-width: 1px; }
    .border-t { border-top-width: 1px; }
    .border-dashed { border-style: dashed; }
    .border-slate-400 { border-color: #94a3b8; }
    .border-slate-200 { border-color: #e2e8f0; }
    .border-amber-300 { border-color: #fcd34d; }
    .flex { display: flex; }
    .justify-between { justify-content: space-between; }
    .space-y-0\\.5 > * + * { margin-top: 2px; }
    .space-y-1 > * + * { margin-top: 4px; }
    .space-y-2 > * + * { margin-top: 8px; }
  </style>
</head>
<body>
  <div class="receipt-print-container">
    ${receiptHtml}
  </div>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe?.contentWindow?.focus();
      iframe?.contentWindow?.print();
      setTimeout(() => {
        iframe?.remove();
      }, 2000);
    }, 250);
  };

  const coopName = receipt.settings?.coop_name || "Koperasi Jasa Syariah Dinas Kesehatan Pidie";
  const formattedDate = formatInvoiceDateTime(receipt.waktu);

  // Resolusi nama bidang / ruang / tim untuk kolom 'Kepada' dan 'Dept.'
  let targetDept = receipt.departmentName;
  let targetPerson = receipt.departmentPj;

  if (receipt.customerType === "ruang_bidang") {
    targetDept = receipt.departmentName || receipt.customerName || "[Nama Bidang / Ruang / Tim]";
    if (!targetPerson && departments) {
      const d = departments.find(
        (dept) => dept.namaRuang === targetDept || dept.namaRuang === receipt.customerName
      );
      if (d) targetPerson = d.penanggungJawab;
    }
  } else if (receipt.customerType === "anggota") {
    // Jika departmentName kosong, "-" atau sama dengan customerName, cari dari unitKerja anggota
    if (!targetDept || targetDept === "-" || targetDept === receipt.customerName) {
      const mem = members?.find(
        (m) =>
          (receipt.memberNip && m.nip === receipt.memberNip) ||
          m.nama.trim().toLowerCase() === receipt.customerName?.trim().toLowerCase()
      );
      if (mem?.unitKerja) {
        targetDept = mem.unitKerja;
      }
    }
    // Jika masih belum ada, defaultkan ke Dinas Kesehatan
    if (!targetDept || targetDept === "-") {
      targetDept = "Dinas Kesehatan";
    }
    if (!targetPerson) {
      targetPerson = receipt.customerName;
    }
  } else {
    // Umum
    targetDept = receipt.departmentName || receipt.customerName || "Pelanggan Umum";
  }

  const targetPj =
    targetPerson && targetPerson !== targetDept ? `u.p. ${targetPerson}` : "";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 md:p-6 backdrop-blur-xs overflow-y-auto">
      <div
        className={`relative flex flex-col max-h-[94vh] w-full ${viewMode === "invoice" ? "max-w-4xl" : "max-w-md"
          } rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200 transition-all duration-200`}
      >
        {/* Header Dialog */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3.5 print:hidden">
          <div className="flex items-center gap-2.5">
            {viewMode === "invoice" ? (
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-100 text-blue-700">
                <FileText className="h-4 w-4" />
              </div>
            ) : (
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700">
                <Receipt className="h-4 w-4" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">
                  {viewMode === "invoice"
                    ? "Faktur Penjualan (Invoice)"
                    : "Struk Kasir Koperasi"}
                </h3>
                {isRuangBidang && (
                  <span className="flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700 border border-blue-200">
                    <Building2 className="h-2.5 w-2.5" />
                    Ruang / Bidang
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500">
                No. Transaksi: <span className="font-mono font-medium">{receipt.noTransaksi}</span>
              </p>
            </div>
          </div>

          {/* Toggle View Mode Switcher */}
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-200/80 p-0.5 rounded-xl text-xs font-medium">
              <button
                type="button"
                onClick={() => setViewMode("invoice")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${viewMode === "invoice"
                  ? "bg-white text-blue-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Faktur (A4)
              </button>
              <button
                type="button"
                onClick={() => setViewMode("struk")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition ${viewMode === "struk"
                  ? "bg-white text-emerald-700 shadow-xs font-semibold"
                  : "text-slate-600 hover:text-slate-900"
                  }`}
              >
                <Receipt className="h-3.5 w-3.5" />
                Struk Thermal
              </button>
            </div>

            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
              title="Tutup"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 bg-slate-100 flex justify-center">
          {/* =========================================
              VIEW 1: FAKTUR PENJUALAN (SESUAI GAMBAR)
              ========================================= */}
          {viewMode === "invoice" && (
            <div
              id="invoice-print-area"
              className="w-full max-w-[800px] bg-white p-6 md:p-8 rounded-lg shadow-sm border border-slate-300 font-sans text-xs text-slate-800"
            >
              {/* Header: Dari, Kepada, Faktur Penjualan */}
              <div className="flex flex-col md:flex-row justify-between items-start gap-4 pb-3">
                {/* Kotak Logo, Dari & Kepada */}
                <div className="flex flex-wrap sm:flex-nowrap items-start gap-2.5 w-full md:w-auto shrink-0">
                  {/* Logo Koperasi */}
                  <div className="w-[54px] h-[54px] shrink-0 flex items-center justify-center mt-0.5">
                    <img
                      src={KOPERASI_LOGO_BASE64}
                      alt="Logo Koperasi"
                      className="w-[52px] h-[52px] object-contain rounded-full drop-shadow-2xs"
                    />
                  </div>

                  {/* Kotak Dari */}
                  <div className="w-full sm:w-[160px] min-h-[62px] border border-[#7092be] rounded-xs p-2 flex flex-col justify-start bg-white shrink-0">
                    <span className="text-[10px] text-slate-600 font-semibold uppercase tracking-wider">
                      Dari
                    </span>
                    <span className="text-[11px] font-bold text-slate-900 mt-1 leading-snug">
                      {coopName}
                    </span>
                  </div>

                  {/* Kotak Kepada */}
                  <div className="w-full sm:w-[195px] min-h-[62px] border border-[#7092be] rounded-xs p-2 flex flex-col justify-start bg-white shrink-0">
                    <span className="text-[10px] text-slate-600 font-semibold uppercase tracking-wider">
                      Kepada:
                    </span>
                    <span className="text-[11px] font-bold text-slate-900 mt-1 leading-snug">
                      {targetDept}
                    </span>
                    {targetPj && (
                      <span className="text-[10px] text-slate-600 mt-1 italic truncate" title={targetPj}>
                        {targetPj}
                      </span>
                    )}
                  </div>
                </div>

                {/* Info Faktur Penjualan */}
                <div className="text-right w-full md:w-auto shrink-0 whitespace-nowrap ml-auto">
                  <h2 className="text-lg md:text-xl font-extrabold tracking-tight text-slate-900 uppercase whitespace-nowrap text-right">
                    FAKTUR PENJUALAN
                  </h2>
                  <div className="mt-1 text-[11px] text-slate-800 space-y-0.5 inline-block text-left whitespace-nowrap">
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-20 text-slate-700 whitespace-nowrap">No Transaksi</span>
                      <span className="text-slate-500">:</span>
                      <span className="font-mono font-semibold text-slate-900 whitespace-nowrap pl-1">
                        {receipt.noTransaksi}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-20 text-slate-700 whitespace-nowrap">Tanggal</span>
                      <span className="text-slate-500">:</span>
                      <span className="font-medium text-slate-900 whitespace-nowrap pl-1">
                        {formatInvoiceDateTime(receipt.waktu)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-20 text-slate-700 whitespace-nowrap">Dept.</span>
                      <span className="text-slate-500">:</span>
                      <span
                        className="font-medium text-slate-900 whitespace-nowrap pl-1 truncate max-w-[200px]"
                        title={targetDept}
                      >
                        {targetDept}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="w-20 text-slate-700 whitespace-nowrap">Kode Sales</span>
                      <span className="text-slate-500">:</span>
                      <span className="font-medium text-slate-900 whitespace-nowrap pl-1">
                        {receipt.kasirNama || "-"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabel Barang Faktur Penjualan */}
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse border border-[#7092be] text-[11px]">
                  <thead>
                    <tr className="bg-[#d9e8fb] text-slate-900 font-bold border-b border-[#7092be]">
                      <th className="py-1.5 px-2 text-center w-[5%] border-r border-[#7092be]">
                        No.
                      </th>
                      <th className="py-1.5 px-2 text-left w-[15%] border-r border-[#7092be]">
                        Kode Item
                      </th>
                      <th className="py-1.5 px-2 text-left w-[36%] border-r border-[#7092be]">
                        Nama Item
                      </th>
                      <th className="py-1.5 px-2 text-right w-[8%] border-r border-[#7092be]">
                        Jumlah
                      </th>
                      <th className="py-1.5 px-2 text-center w-[9%] border-r border-[#7092be]">
                        Satuan
                      </th>
                      <th className="py-1.5 px-2 text-right w-[13%] border-r border-[#7092be]">
                        Harga
                      </th>
                      <th className="py-1.5 px-2 text-right w-[14%]">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipt.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/20">
                        <td className="py-1 px-2 text-center border-r border-[#7092be] text-slate-700">
                          {idx + 1}
                        </td>
                        <td className="py-1 px-2 border-r border-[#7092be] font-mono text-slate-800">
                          {item.kodeItem || `ITM-${String(idx + 1).padStart(3, "0")}`}
                        </td>
                        <td className="py-1 px-2 border-r border-[#7092be] text-slate-900 font-medium">
                          <div>{item.namaProduk}</div>
                          {item.catatan && (
                            <div className="text-[9.5px] text-slate-500 italic pl-1">
                              Note: {item.catatan}
                            </div>
                          )}
                        </td>
                        <td className="py-1 px-2 text-right border-r border-[#7092be] font-mono text-slate-800">
                          {formatInvoiceQty(item.jumlah)}
                        </td>
                        <td className="py-1 px-2 text-center border-r border-[#7092be] uppercase text-slate-800">
                          {item.satuan || "PCS"}
                        </td>
                        <td className="py-1 px-2 text-right border-r border-[#7092be] font-mono text-slate-800">
                          {formatAccountingNumber(item.hargaJualSatuan)}
                        </td>
                        <td className="py-1 px-2 text-right font-mono font-medium text-slate-900">
                          {formatAccountingNumber(item.subtotal)}
                        </td>
                      </tr>
                    ))}

                    {/* Baris kosong penyeimbang tampilan form faktur */}
                    {Array.from({ length: Math.max(0, 5 - receipt.items.length) }).map(
                      (_, i) => (
                        <tr key={`empty-${i}`}>
                          <td className="py-2.5 px-2 border-r border-[#7092be]">&nbsp;</td>
                          <td className="border-r border-[#7092be]"></td>
                          <td className="border-r border-[#7092be]"></td>
                          <td className="border-r border-[#7092be]"></td>
                          <td className="border-r border-[#7092be]"></td>
                          <td className="border-r border-[#7092be]"></td>
                          <td></td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>

              {/* Bagian Bawah: Keterangan, Tanda Tangan & Sub Total */}
              <div className="flex border-x border-b border-[#7092be] bg-white">
                {/* Kolom Kiri: Keterangan & TTD */}
                <div className="w-[63%] border-r border-[#7092be] p-2.5 flex flex-col justify-between">
                  <div className="text-[11px] text-slate-800">
                    <span className="font-semibold">Keterangan :</span>{" "}
                    <span className="text-slate-600">
                      {receipt.keterangan ||
                        (receipt.customerType === "ruang_bidang"
                          ? `Kasbon tagihan internal ${targetDept}`
                          : "Transaksi Penjualan Koperasi")}
                    </span>
                  </div>

                  {/* Dua Kolom Tanda Tangan */}
                  <div className="mt-5 grid grid-cols-2 gap-4 text-center text-[10.5px]">
                    {/* TTD 1: Koperasi Dinkes */}
                    <div className="flex flex-col items-center justify-between">
                      <span className="invisible select-none">Penerima</span>
                      <div className="h-12"></div>
                      <span className="font-semibold text-slate-900 border-t border-slate-400 pt-1 px-3 inline-block">
                        {coopName}
                      </span>
                    </div>

                    {/* TTD 2: Penerima */}
                    <div className="flex flex-col items-center justify-between">
                      <span className="font-medium text-slate-800">Penerima</span>
                      <div className="h-12"></div>
                      <span className="font-semibold text-slate-900 border-t border-slate-400 pt-1 px-3 inline-block truncate max-w-[180px]">
                        {targetDept}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Kolom Kanan: Rincian Total */}
                <div className="w-[37%] p-2.5 flex flex-col justify-start space-y-1 text-[11px]">
                  <div className="flex justify-between items-center">
                    <span className="font-medium text-slate-700">Sub Total</span>
                    <span className="text-slate-400">:</span>
                    <span className="font-mono font-semibold text-slate-900 min-w-[85px] text-right">
                      {formatAccountingNumber(receipt.subtotal)}
                    </span>
                  </div>

                  {receipt.diskonNominal > 0 && (
                    <div className="flex justify-between items-center text-emerald-700">
                      <span>Diskon</span>
                      <span>:</span>
                      <span className="font-mono min-w-[85px] text-right">
                        -{formatAccountingNumber(receipt.diskonNominal)}
                      </span>
                    </div>
                  )}

                  {receipt.nominalKasbon !== undefined && receipt.nominalKasbon > 0 && (
                    <div className="flex justify-between items-center text-amber-900 font-semibold pt-1 border-t border-slate-200">
                      <span>Total Kasbon</span>
                      <span>:</span>
                      <span className="font-mono min-w-[85px] text-right">
                        {formatAccountingNumber(receipt.nominalKasbon)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-xs font-bold text-slate-900 pt-1 border-t border-[#7092be]">
                    <span>Total</span>
                    <span>:</span>
                    <span className="font-mono min-w-[85px] text-right text-sm">
                      {formatAccountingNumber(receipt.totalAkhir)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* =========================================
              VIEW 2: STRUK THERMAL (ROLL 58/80MM)
              ========================================= */}
          {viewMode === "struk" && (
            <div
              id="thermal-receipt-print-area"
              className={`bg-white p-5 shadow-sm border border-dashed border-slate-300 font-mono text-xs leading-relaxed text-slate-800 ${is58mm ? "w-[280px]" : "w-[360px]"
                }`}
            >
              {/* Header Struk */}
              <div className="text-center pb-3">
                <h4 className="font-bold text-sm tracking-tight text-slate-900 uppercase">
                  {coopName}
                </h4>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {receipt.settings?.coop_address || "Gedung Kantor Dinas Kesehatan"}
                </p>
                {receipt.settings?.coop_phone && (
                  <p className="text-[10px] text-slate-500">Telp: {receipt.settings.coop_phone}</p>
                )}
              </div>

              <div className="border-b border-dashed border-slate-400 my-2"></div>

              {/* Info Transaksi */}
              <div className="space-y-0.5 text-[11px]">
                <div className="flex justify-between">
                  <span>No. TRX:</span>
                  <span className="font-bold">{receipt.noTransaksi}</span>
                </div>
                <div className="flex justify-between">
                  <span>Waktu:</span>
                  <span>{formattedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir:</span>
                  <span>{receipt.kasirNama}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pelanggan:</span>
                  <span className="font-medium text-right truncate max-w-[150px]">
                    {receipt.customerType === "umum"
                      ? receipt.customerName || "Umum"
                      : receipt.customerType === "anggota"
                        ? `${receipt.customerName || "Anggota"} (${receipt.memberNip || ""})`
                        : receipt.customerName || "Ruang/Bidang"}
                  </span>
                </div>
              </div>

              <div className="border-b border-dashed border-slate-400 my-2"></div>

              {/* Daftar Item Belanja */}
              <div className="space-y-2 text-[11px]">
                {receipt.items.map((item, idx) => (
                  <div key={idx}>
                    <div className="font-medium text-slate-900">{item.namaProduk}</div>
                    {item.catatan && (
                      <div className="text-[10px] text-slate-500 italic pl-1">
                        Note: {item.catatan}
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>
                        {item.jumlah} x {formatRupiah(item.hargaJualSatuan)}
                        {item.diskon ? ` (Disc: -${formatRupiah(item.diskon)})` : ""}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-b border-dashed border-slate-400 my-2"></div>

              {/* Rekapitulasi Pembayaran */}
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>{formatRupiah(receipt.subtotal)}</span>
                </div>
                {receipt.diskonNominal > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Diskon:</span>
                    <span>-{formatRupiah(receipt.diskonNominal)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-xs pt-1 border-t border-slate-200 text-slate-900">
                  <span>TOTAL AKHIR:</span>
                  <span>{formatRupiah(receipt.totalAkhir)}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span>Metode Bayar:</span>
                  <span className="uppercase font-semibold">{receipt.metodeBayar}</span>
                </div>

                {receipt.uangDiterima !== undefined && receipt.uangDiterima > 0 && (
                  <>
                    <div className="flex justify-between">
                      <span>Uang Diterima:</span>
                      <span>{formatRupiah(receipt.uangDiterima)}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span>Kembalian:</span>
                      <span>{formatRupiah(receipt.kembalian || 0)}</span>
                    </div>
                  </>
                )}

                {receipt.nominalKasbon !== undefined && receipt.nominalKasbon > 0 && (
                  <div className="mt-1 pt-1 border-t border-dashed border-amber-300 bg-amber-50/50 p-1 rounded text-[10px]">
                    <div className="flex justify-between font-semibold text-amber-900">
                      <span>Kasbon Transaksi:</span>
                      <span>{formatRupiah(receipt.nominalKasbon)}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-b border-dashed border-slate-400 my-3"></div>

              {/* Footer Struk */}
              <div className="text-center text-[10px] text-slate-500 space-y-1">
                <p className="whitespace-pre-line">
                  {receipt.settings?.receipt_footer || "Terima kasih atas kunjungan Anda"}
                </p>
                <p className="text-[9px] text-slate-400">
                  Simpan struk ini sebagai bukti pembayaran sah
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-white px-5 py-3 print:hidden">
          <div className="text-xs text-slate-500">
            {viewMode === "invoice" ? (
              <span>Format dokumen A4 siap cetak untuk arsip / SPJ dinas</span>
            ) : (
              <span>Format struk thermal {is58mm ? "58mm" : "80mm"}</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Tutup / Transaksi Baru
            </button>
            <button
              onClick={viewMode === "invoice" ? handlePrintInvoice : handlePrintThermal}
              className={`flex items-center justify-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white shadow-sm transition active:scale-[0.98] ${viewMode === "invoice"
                ? "bg-blue-600 hover:bg-blue-700"
                : "bg-emerald-600 hover:bg-emerald-700"
                }`}
            >
              <Printer className="h-4 w-4" />
              {viewMode === "invoice" ? "Cetak Faktur Penjualan" : "Cetak Struk"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
