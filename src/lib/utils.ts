import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function terbilang(n: number): string {
  if (n <= 0) return "Nol Rupiah";
  const satuan = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
  function konversi(angka: number): string {
    if (angka < 12) return satuan[angka];
    if (angka < 20) return konversi(angka - 10) + " Belas";
    if (angka < 100) return konversi(Math.floor(angka / 10)) + " Puluh " + konversi(angka % 10);
    if (angka < 200) return "Seratus " + konversi(angka - 100);
    if (angka < 1000) return konversi(Math.floor(angka / 100)) + " Ratus " + konversi(angka % 100);
    if (angka < 2000) return "Seribu " + konversi(angka - 1000);
    if (angka < 1000000) return konversi(Math.floor(angka / 1000)) + " Ribu " + konversi(angka % 1000);
    if (angka < 1000000000) return konversi(Math.floor(angka / 1000000)) + " Juta " + konversi(angka % 1000000);
    if (angka < 1000000000000) return konversi(Math.floor(angka / 1000000000)) + " Milyar " + konversi(angka % 1000000000);
    return "";
  }
  return konversi(n).replace(/\s+/g, " ").trim() + " Rupiah";
}

export function formatAccountingNumber(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function formatInvoiceQty(qty: number): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(qty || 0);
}

export function formatInvoiceDateTime(dateInput: string | Date): string {
  try {
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    const seconds = String(d.getSeconds()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}.${minutes}.${seconds}`;
  } catch {
    return String(dateInput);
  }
}
