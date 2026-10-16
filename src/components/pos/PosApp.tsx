"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  ShoppingCart,
  LayoutDashboard,
  CreditCard,
  Package,
  Clock,
  Search,
  Plus,
  Minus,
  Trash2,
  Lock,
  Unlock,
  AlertTriangle,
  FileText,
  User,
  LogOut,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Printer,
  ChevronRight,
  TrendingUp,
  SlidersHorizontal,
  Building2,
  UserCheck,
  BookOpen,
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  Calendar,
  Download,
  Upload,
  FileSpreadsheet,
  X,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import {
  loginAction,
  logoutAction,
  getPosInitialDataAction,
  getDashboardDataAction,
  getReceivablesListAction,
  getShiftHistoryAction,
  getCashLedgerDataAction,
  getTransactionReceiptDataAction,
} from "@/app/actions";
import { PosCheckoutModal } from "./PosCheckoutModal";
import { ReceiptPrint, type ReceiptData } from "./ReceiptPrint";
import { ShiftModal } from "./ShiftModal";
import { ProductModal } from "./ProductModal";
import { KasbonPayModal } from "./KasbonPayModal";
import { VoidModal } from "./VoidModal";
import { DepartmentModal } from "./DepartmentModal";
import { MemberModal } from "./MemberModal";
import { CashWithdrawalModal } from "./CashWithdrawalModal";
import { ManualCashInModal } from "./ManualCashInModal";
import { ProductImportExportModal } from "./ProductImportExportModal";
import { CashSlipPrint } from "./CashSlipPrint";
import type { Product, Category, Member, Department, Shift } from "@/lib/db/schema";
import type { CashLedgerItem, CashLedgerSummary } from "@/lib/services/cash-ledger-service";

interface CartItem {
  product: Product;
  jumlah: number;
  diskon?: number;
  subtotal: number;
  catatan?: string;
}

export function PosApp({
  initialData,
}: {
  initialData: {
    user: { userId: number; username: string; nama: string; role: string } | null;
    products: Product[];
    categories: Category[];
    members: Member[];
    departments: Department[];
    activeShift: Shift | null;
    settings: Record<string, string>;
  };
}) {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<
    "pos" | "dashboard" | "kasbon" | "buku_kas" | "products" | "shifts"
  >("pos");

  // Core Data State
  const [currentUser, setCurrentUser] = useState(initialData.user);
  const [productsList, setProductsList] = useState<Product[]>(initialData.products);
  const [categoriesList, setCategoriesList] = useState<Category[]>(initialData.categories);
  const [membersList, setMembersList] = useState<Member[]>(initialData.members);
  const [departmentsList, setDepartmentsList] = useState<Department[]>(initialData.departments);
  const [activeShift, setActiveShift] = useState<Shift | null>(initialData.activeShift);
  const [settings] = useState<Record<string, string>>(initialData.settings);

  // POS State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Modals state
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [receiptData, setReceiptData] = useState<ReceiptData | null>(null);
  const [shiftModalMode, setShiftModalMode] = useState<"open" | "close" | "cash_movement" | null>(null);
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [isImportExportOpen, setIsImportExportOpen] = useState(false);
  const [importExportTab, setImportExportTab] = useState<"import" | "export" | "template">("import");
  const [catalogSearch, setCatalogSearch] = useState("");
  const [catalogJenisFilter, setCatalogJenisFilter] = useState<string>("all");
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState<string>("all");
  const [selectedReceivableToPay, setSelectedReceivableToPay] = useState<any>(null);
  const [transactionToVoid, setTransactionToVoid] = useState<any>(null);
  const [kasbonSubTab, setKasbonSubTab] = useState<"tagihan" | "bidang" | "anggota">("tagihan");
  const [isDepartmentModalOpen, setIsDepartmentModalOpen] = useState(false);
  const [departmentToEdit, setDepartmentToEdit] = useState<Department | null>(null);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [memberToEdit, setMemberToEdit] = useState<Member | null>(null);

  // Buku Kas Koperasi state
  const [cashLedgerSummary, setCashLedgerSummary] = useState<CashLedgerSummary | null>(null);
  const [cashLedgerList, setCashLedgerList] = useState<CashLedgerItem[]>([]);
  const [isCashWithdrawalModalOpen, setIsCashWithdrawalModalOpen] = useState(false);
  const [isManualCashInModalOpen, setIsManualCashInModalOpen] = useState(false);
  const [cashSlipToPrint, setCashSlipToPrint] = useState<CashLedgerItem | null>(null);
  const [isCashSlipModalOpen, setIsCashSlipModalOpen] = useState(false);
  const [cashFilterJenis, setCashFilterJenis] = useState<"semua" | "keluar" | "masuk">("semua");
  const [cashSearchQuery, setCashSearchQuery] = useState("");

  // Dashboard & History state
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [receivablesList, setReceivablesList] = useState<any[]>([]);
  const [shiftHistoryList, setShiftHistoryList] = useState<Shift[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  // Login form state
  const [loginUsername, setLoginUsername] = useState("kasir");
  const [loginPassword, setLoginPassword] = useState("kasir123");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Refresh all state from server
  const refreshAppData = async () => {
    setLoadingData(true);
    try {
      const posData = await getPosInitialDataAction();
      setCurrentUser(posData.user);
      setProductsList(posData.products as Product[]);
      setCategoriesList(posData.categories);
      setMembersList(posData.members);
      setDepartmentsList(posData.departments);
      setActiveShift(posData.activeShift);

      if (activeTab === "dashboard") {
        const d = await getDashboardDataAction();
        setDashboardData(d);
      } else if (activeTab === "kasbon") {
        const r = await getReceivablesListAction();
        setReceivablesList(r);
      } else if (activeTab === "buku_kas") {
        const bk = await getCashLedgerDataAction();
        if (bk.success && bk.summary && bk.list) {
          setCashLedgerSummary(bk.summary);
          setCashLedgerList(bk.list);
        }
      } else if (activeTab === "shifts") {
        const s = await getShiftHistoryAction();
        setShiftHistoryList(s);
      }
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (activeTab === "dashboard") {
      getDashboardDataAction().then(setDashboardData);
    } else if (activeTab === "kasbon") {
      getReceivablesListAction().then(setReceivablesList);
    } else if (activeTab === "buku_kas") {
      getCashLedgerDataAction().then((bk) => {
        if (bk.success && bk.summary && bk.list) {
          setCashLedgerSummary(bk.summary);
          setCashLedgerList(bk.list);
        }
      });
    } else if (activeTab === "shifts") {
      getShiftHistoryAction().then(setShiftHistoryList);
    }
  }, [activeTab]);

  // Handle Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);

    const formData = new FormData();
    formData.append("username", loginUsername);
    formData.append("password", loginPassword);

    const res = await loginAction(formData);
    if (!res.success) {
      setLoginError(res.error || "Gagal masuk");
      setLoginLoading(false);
      return;
    }

    await refreshAppData();
    setLoginLoading(false);
  };

  // Handle Logout
  const handleLogout = async () => {
    await logoutAction();
    setCurrentUser(null);
    setCart([]);
  };

  // Cart operations
  const addToCart = (product: Product) => {
    // Check if goods has zero stock
    if (product.jenis === "barang" && product.stok <= 0) {
      if (settings.allow_negative_stock !== "true") {
        alert(`Stok "${product.nama}" habis (0)!`);
        return;
      }
    }

    setCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = updated[existingIndex].jumlah + 1;
        updated[existingIndex] = {
          ...updated[existingIndex],
          jumlah: newQty,
          subtotal: newQty * product.hargaJual - (updated[existingIndex].diskon || 0),
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            product,
            jumlah: 1,
            diskon: 0,
            subtotal: product.hargaJual,
          },
        ];
      }
    });
  };

  const updateCartQty = (productId: number, delta: number) => {
    setCart((prev) => {
      return prev
        .map((item) => {
          if (item.product.id === productId) {
            const newQty = item.jumlah + delta;
            if (newQty <= 0) return null;
            return {
              ...item,
              jumlah: newQty,
              subtotal: newQty * item.product.hargaJual - (item.diskon || 0),
            };
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const removeCartItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartItemNote = (productId: number, note: string) => {
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, catatan: note } : item))
    );
  };

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return productsList.filter((p) => {
      // Category filter
      if (selectedCategory === "fav" && p.isFavorite !== 1) return false;
      if (selectedCategory === "jasa" && p.jenis !== "jasa") return false;
      if (selectedCategory === "barang" && p.jenis !== "barang") return false;
      if (
        selectedCategory !== "all" &&
        selectedCategory !== "fav" &&
        selectedCategory !== "jasa" &&
        selectedCategory !== "barang"
      ) {
        if (p.kategoriId !== Number(selectedCategory)) return false;
      }

      // Search filter (name, sku, or barcode)
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase().trim();
        const matchName = p.nama.toLowerCase().includes(q);
        const matchSku = p.sku.toLowerCase().includes(q);
        const matchBarcode = p.barcode ? p.barcode.toLowerCase().includes(q) : false;
        return matchName || matchSku || matchBarcode;
      }

      return true;
    });
  }, [productsList, selectedCategory, searchQuery]);

  // Handle barcode scanner input on Enter
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim() !== "") {
      const match = productsList.find(
        (p) =>
          p.barcode === searchQuery.trim() ||
          p.sku.toLowerCase() === searchQuery.trim().toLowerCase()
      );
      if (match) {
        addToCart(match);
        setSearchQuery("");
      }
    }
  };

  const cartSubtotal = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.subtotal, 0);
  }, [cart]);

  const filteredCashLedger = useMemo(() => {
    return cashLedgerList.filter((item) => {
      const matchJenis = cashFilterJenis === "semua" || item.jenis === cashFilterJenis;
      const q = cashSearchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.noBukti.toLowerCase().includes(q) ||
        (item.namaPengelola && item.namaPengelola.toLowerCase().includes(q)) ||
        item.keterangan.toLowerCase().includes(q) ||
        item.petugasNama.toLowerCase().includes(q);
      return matchJenis && matchSearch;
    });
  }, [cashLedgerList, cashFilterJenis, cashSearchQuery]);

  // Filtered Catalog untuk Tab Master Barang & Jasa
  const filteredCatalog = useMemo(() => {
    return productsList.filter((p) => {
      const q = catalogSearch.toLowerCase().trim();
      const matchSearch =
        !q ||
        p.nama.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q));
      const matchJenis = catalogJenisFilter === "all" || p.jenis === catalogJenisFilter;
      const matchCategory =
        catalogCategoryFilter === "all" || String(p.kategoriId) === catalogCategoryFilter;
      return matchSearch && matchJenis && matchCategory;
    });
  }, [productsList, catalogSearch, catalogJenisFilter, catalogCategoryFilter]);

  // LOGIN SCREEN OVERLAY (Jika Belum Login)
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-100 p-8">
          <div className="text-center pb-6">
            <div className="inline-flex items-center justify-center h-16 w-16 rounded-full overflow-hidden bg-white mb-3 shadow-md border border-slate-200">
              <img
                src="/images/logo-koperasi.png"
                alt="Logo Koperasi"
                className="h-full w-full object-contain"
              />
            </div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Sistem POS Koperasi</h1>
            <p className="text-xs text-slate-500 mt-1">Dinas Kesehatan - Akses Masuk Kasir & Petugas</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {loginError && (
              <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700 border border-red-200">
                {loginError}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
              <input
                type="text"
                required
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
                placeholder="kasir"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition active:scale-[0.98] disabled:opacity-50 mt-2"
            >
              {loginLoading ? "Memverifikasi..." : "Masuk ke Sistem Kasir"}
            </button>
          </form>

          {/* Quick preset account for dev / test */}
          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-400 block mb-2">Preset Akun Pengujian:</span>
            <div className="flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setLoginUsername("kasir");
                  setLoginPassword("kasir123");
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium"
              >
                Kasir
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginUsername("bendahara");
                  setLoginPassword("bendahara123");
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium"
              >
                Bendahara
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginUsername("admin");
                  setLoginPassword("admin123");
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium"
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col antialiased text-slate-900">
      {/* TOP APPLICATION HEADER */}
      <header className="bg-white border-b border-slate-200 px-6 py-3 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 rounded-full overflow-hidden flex items-center justify-center shadow-xs border border-slate-200/80 bg-white">
              <img
                src="/images/logo-koperasi.png"
                alt="Logo Koperasi"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-900 uppercase">
                {settings.coop_name || "Koperasi Jasa Syariah Dinas Kesehatan Pidie"}
              </h1>
              <p className="text-[11px] text-slate-500 font-medium">Sistem POS Penjualan ATK & Jasa Fotocopy</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 ml-6 border-l border-slate-200 pl-6">
            <button
              onClick={() => setActiveTab("pos")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "pos"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              Kasir (POS)
            </button>

            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "dashboard"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              Dashboard & Laporan
            </button>

            <button
              onClick={() => setActiveTab("kasbon")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "kasbon"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <CreditCard className="h-4 w-4" />
              Kelola Kasbon
            </button>

            <button
              onClick={() => setActiveTab("buku_kas")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "buku_kas"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Buku Kas
            </button>

            <button
              onClick={() => setActiveTab("products")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "products"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Package className="h-4 w-4" />
              Master Barang & Jasa
            </button>

            <button
              onClick={() => setActiveTab("shifts")}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === "shifts"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Clock className="h-4 w-4" />
              Shift & Kas
            </button>
          </nav>
        </div>

        {/* User & Shift Status in Header */}
        <div className="flex items-center gap-3">
          {/* Shift Indicator */}
          {activeShift ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <div className="text-[11px] leading-tight">
                <span className="font-semibold text-emerald-900">Shift Aktif</span>
                <span className="text-slate-500 ml-1.5 font-mono">
                  Modal: {formatRupiah(activeShift.modalAwal)}
                </span>
              </div>
              <button
                onClick={() => setShiftModalMode("close")}
                className="ml-1 text-[11px] font-semibold text-amber-700 hover:underline"
              >
                Tutup
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShiftModalMode("open")}
              className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold px-3 py-1.5 rounded-xl shadow-xs transition"
            >
              <Unlock className="h-3.5 w-3.5" />
              Buka Shift Kasir
            </button>
          )}

          {/* User profile & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
            <div className="text-right leading-tight">
              <div className="text-xs font-bold text-slate-800">{currentUser.nama}</div>
              <div className="text-[10px] text-slate-500 capitalize">{currentUser.role}</div>
            </div>
            <button
              onClick={handleLogout}
              title="Keluar"
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 overflow-hidden p-4">
        {/* TAB 1: KASIR (POS) */}
        {activeTab === "pos" && (
          <div className="h-[calc(100vh-84px)] grid grid-cols-12 gap-4">
            {/* LEFT: Product Catalog & Fast Search (8 Columns) */}
            <div className="col-span-8 flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              {/* Search & Filter Bar */}
              <div className="p-4 border-b border-slate-100 space-y-3">
                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    placeholder="Cari nama barang, jasa fotocopy, atau scan barcode (Enter)..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-xs focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-200 outline-hidden transition"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    >
                      Hapus
                    </button>
                  )}
                </div>

                {/* Category Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                  <button
                    onClick={() => setSelectedCategory("all")}
                    className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 ${
                      selectedCategory === "all"
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Semua ({productsList.length})
                  </button>

                  <button
                    onClick={() => setSelectedCategory("fav")}
                    className={`flex items-center gap-1 px-3 py-1.5 rounded-xl font-medium transition shrink-0 ${
                      selectedCategory === "fav"
                        ? "bg-amber-500 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Sparkles className={`h-3 w-3 ${selectedCategory === "fav" ? "text-white" : "text-slate-400"}`} />
                    Tombol Cepat Favorit
                  </button>

                  <button
                    onClick={() => setSelectedCategory("jasa")}
                    className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 ${
                      selectedCategory === "jasa"
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Jasa Fotocopy & Cetak
                  </button>

                  <button
                    onClick={() => setSelectedCategory("barang")}
                    className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 ${
                      selectedCategory === "barang"
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    Barang ATK Fisik
                  </button>

                  {categoriesList.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(String(cat.id))}
                      className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 ${
                        selectedCategory === String(cat.id)
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {cat.nama}
                    </button>
                  ))}
                </div>
              </div>

              {/* Product Grid */}
              <div className="flex-1 overflow-y-auto p-4">
                {filteredProducts.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <Package className="h-10 w-10 mb-2 stroke-[1.5]" />
                    <p className="text-xs">Tidak ada barang atau jasa yang cocok</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-3">
                    {filteredProducts.map((p) => {
                      const isJasa = p.jenis === "jasa";
                      const isOutOfStock = !isJasa && p.stok <= 0;

                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => addToCart(p)}
                          className={`flex flex-col justify-between text-left p-3.5 rounded-2xl border transition relative overflow-hidden group active:scale-[0.98] ${
                            isOutOfStock
                              ? "border-red-200 bg-red-50/30 opacity-70"
                              : isJasa
                              ? "border-blue-200 bg-blue-50/20 hover:border-blue-400 hover:bg-blue-50/50"
                              : "border-slate-200 bg-white hover:border-emerald-400 hover:shadow-sm"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 mb-1.5">
                              <span
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md uppercase tracking-wider ${
                                  isJasa ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {isJasa ? "Jasa" : p.satuan}
                              </span>

                              {p.isFavorite === 1 && (
                                <Sparkles className="h-3 w-3 text-amber-500 fill-amber-500" />
                              )}
                            </div>

                            <h3 className="font-semibold text-xs text-slate-900 line-clamp-2 leading-snug">
                              {p.nama}
                            </h3>
                            <span className="text-[10px] font-mono text-slate-400 mt-0.5 block">
                              {p.sku}
                            </span>
                          </div>

                          <div className="flex items-end justify-between mt-3 pt-2 border-t border-slate-100">
                            <div>
                              <span className="text-xs font-bold text-slate-900 font-mono">
                                {formatRupiah(p.hargaJual)}
                              </span>
                              {isJasa && (
                                <span className="text-[10px] text-slate-400 block">per {p.satuan}</span>
                              )}
                            </div>

                            {!isJasa && (
                              <span
                                className={`text-[10px] font-medium font-mono ${
                                  isOutOfStock
                                    ? "text-red-600 font-bold"
                                    : p.stok <= p.stokMinimum
                                    ? "text-amber-600 font-semibold"
                                    : "text-slate-500"
                                }`}
                              >
                                {isOutOfStock ? "Habis" : `Stok: ${p.stok}`}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Active Cart & Checkout (4 Columns) */}
            <div className="col-span-4 flex flex-col h-full bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              {/* Cart Header */}
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Keranjang Belanja ({cart.length})
                  </h2>
                </div>
                {cart.length > 0 && (
                  <button
                    onClick={() => setCart([])}
                    className="text-[11px] font-medium text-red-600 hover:underline"
                  >
                    Kosongkan
                  </button>
                )}
              </div>

              {/* Cart Items List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                {cart.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <ShoppingCart className="h-10 w-10 mb-2 stroke-[1.5]" />
                    <p className="text-xs">Keranjang masih kosong</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Klik produk atau jasa di samping untuk menambahkan
                    </p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.product.id}
                      className="p-3 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <h4 className="text-xs font-semibold text-slate-900 truncate">
                            {item.product.nama}
                          </h4>
                          <span className="text-[11px] text-slate-500 font-mono">
                            {formatRupiah(item.product.hargaJual)} / {item.product.satuan}
                          </span>
                        </div>
                        <button
                          onClick={() => removeCartItem(item.product.id)}
                          className="text-slate-400 hover:text-red-600 p-1 rounded-md transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Optional Note (e.g. for Photocopy specs) */}
                      {item.product.jenis === "jasa" && (
                        <input
                          type="text"
                          placeholder="Catatan spesifikasi (misal: A4 bolak balik)..."
                          value={item.catatan || ""}
                          onChange={(e) => updateCartItemNote(item.product.id, e.target.value)}
                          className="w-full text-[11px] px-2.5 py-1 rounded-lg border border-slate-200 bg-white placeholder:text-slate-400 outline-hidden focus:border-blue-400"
                        />
                      )}

                      {/* Qty & Subtotal */}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                        <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, -1)}
                            className="p-1 rounded text-slate-600 hover:bg-slate-100"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="font-mono text-xs font-bold px-2">{item.jumlah}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.product.id, 1)}
                            className="p-1 rounded text-slate-600 hover:bg-slate-100"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <span className="font-mono text-xs font-bold text-slate-900">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Cart Sticky Bottom Summary */}
              <div className="p-4 border-t border-slate-200 bg-white space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-500">
                    <span>Subtotal:</span>
                    <span className="font-mono font-medium text-slate-800">
                      {formatRupiah(cartSubtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-1 border-t border-slate-100">
                    <span>Total Pembayaran:</span>
                    <span className="font-mono text-emerald-700 text-base">
                      {formatRupiah(cartSubtotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={() => setIsCheckoutOpen(true)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-md shadow-emerald-600/20 hover:bg-emerald-700 transition active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Bayar / Selesaikan Transaksi
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: DASHBOARD & LAPORAN */}
        {activeTab === "dashboard" && (
          <div className="h-[calc(100vh-84px)] overflow-y-auto space-y-4">
            {/* Top KPI Cards */}
            <div className="grid grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <span className="text-xs font-medium text-slate-500 block mb-1">Penjualan Hari Ini</span>
                <span className="text-xl font-bold font-mono text-slate-900 block">
                  {formatRupiah(dashboardData?.summary?.today?.omset || 0)}
                </span>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  {dashboardData?.summary?.today?.trxCount || 0} transaksi berhasil
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <span className="text-xs font-medium text-slate-500 block mb-1">
                  Laba Kotor Hari Ini (Omset - HPP)
                </span>
                <span className="text-xl font-bold font-mono text-emerald-700 block">
                  {formatRupiah(dashboardData?.summary?.today?.grossProfit || 0)}
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block">Margin keuntungan kotor</span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <span className="text-xs font-medium text-slate-500 block mb-1">
                  Total Kasbon Belum Lunas
                </span>
                <span className="text-xl font-bold font-mono text-amber-700 block">
                  {formatRupiah(dashboardData?.summary?.receivables?.totalOutstanding || 0)}
                </span>
                <span className="text-[11px] text-slate-500 mt-1 block">
                  {dashboardData?.summary?.receivables?.activeDebtorsCount || 0} tagihan aktif
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <span className="text-xs font-medium text-slate-500 block mb-1">
                  Peringatan Stok Menipis
                </span>
                <span
                  className={`text-xl font-bold font-mono block ${
                    (dashboardData?.summary?.lowStock?.count || 0) > 0 ? "text-red-600" : "text-slate-800"
                  }`}
                >
                  {dashboardData?.summary?.lowStock?.count || 0} Barang
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block">Di bawah stok minimum</span>
              </div>
            </div>

            {/* Breakdown Barang vs Jasa (FR-85) */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                  Pemisahan Omset Bulan Ini (FR-85)
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <span className="text-[11px] font-semibold text-slate-700 block">
                      Barang Fisik (ATK)
                    </span>
                    <span className="text-base font-bold font-mono text-slate-900 block mt-1">
                      {formatRupiah(dashboardData?.summary?.thisMonth?.omsetBarang || 0)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                    <span className="text-[11px] font-semibold text-slate-700 block">
                      Jasa Fotocopy & Cetak
                    </span>
                    <span className="text-base font-bold font-mono text-slate-900 block mt-1">
                      {formatRupiah(dashboardData?.summary?.thisMonth?.omsetJasa || 0)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Top Products */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3">
                  Produk & Jasa Terlaris
                </h3>
                <div className="space-y-2 text-xs">
                  {dashboardData?.summary?.topSelling?.length === 0 ? (
                    <span className="text-slate-400 italic">Belum ada transaksi</span>
                  ) : (
                    dashboardData?.summary?.topSelling?.map((top: any, idx: number) => (
                      <div key={idx} className="flex justify-between items-center py-1 border-b border-slate-100">
                        <div className="truncate max-w-[220px]">
                          <span className="font-semibold text-slate-800">{top.namaProduk}</span>
                          <span className="text-[10px] text-slate-400 ml-1.5">({top.jenis})</span>
                        </div>
                        <div className="font-mono text-slate-700 text-right">
                          <span className="font-bold">{top.totalTerjual} terjual</span>
                          <span className="text-slate-400 block text-[10px]">
                            {formatRupiah(top.totalOmset)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Recent Transactions with Void Action */}
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Daftar Transaksi Terbaru
                </h3>
                <button
                  onClick={refreshAppData}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Segarkan
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="p-3">No. Transaksi</th>
                      <th className="p-3">Waktu</th>
                      <th className="p-3">Pelanggan</th>
                      <th className="p-3">Metode Bayar</th>
                      <th className="p-3 text-right">Total Akhir</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dashboardData?.recentTransactions?.map((trx: any) => (
                      <tr key={trx.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-slate-800">{trx.noTransaksi}</td>
                        <td className="p-3 text-slate-500">
                          {new Date(trx.waktu).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="p-3 font-medium text-slate-700">{trx.namaPelanggan || "Umum"}</td>
                        <td className="p-3 uppercase font-medium">{trx.metodeBayar}</td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900">
                          {formatRupiah(trx.totalAkhir)}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              trx.status === "void"
                                ? "bg-red-100 text-red-700"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {trx.status}
                          </span>
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={async () => {
                                const data = await getTransactionReceiptDataAction(trx.id);
                                if (data) setReceiptData(data);
                              }}
                              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1 hover:underline"
                              title="Cetak Dokumen Transaksi"
                            >
                              <Printer className="h-3 w-3" />
                              <span>{trx.customerType === "ruang_bidang" ? "Faktur" : "Struk"}</span>
                            </button>
                            {trx.status !== "void" && (
                              <button
                                onClick={() => setTransactionToVoid(trx)}
                                className="text-[11px] font-semibold text-red-600 hover:text-red-800 hover:underline"
                              >
                                Void
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: KELOLA KASBON */}
        {activeTab === "kasbon" && (
          <div className="h-[calc(100vh-84px)] overflow-y-auto space-y-4">
            {/* Header & Sub-tab Navigation */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">
                    {kasbonSubTab === "tagihan"
                      ? "Daftar Piutang & Kasbon Aktif"
                      : kasbonSubTab === "bidang"
                      ? "Master Data Ruang / Bidang Kantor Dinkes"
                      : "Master Data Anggota Pegawai Dinkes"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {kasbonSubTab === "tagihan"
                      ? "Pantau dan catat pelunasan kasbon pegawai serta ruang/bidang"
                      : kasbonSubTab === "bidang"
                      ? "Kelola daftar ruangan kantor, penanggung jawab, dan kontak WhatsApp"
                      : "Kelola data keanggotaan pegawai dinas, NIP, unit kerja, dan kontak"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={refreshAppData}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Segarkan
                  </button>

                  {kasbonSubTab === "bidang" && (
                    <button
                      onClick={() => {
                        setDepartmentToEdit(null);
                        setIsDepartmentModalOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah Ruang / Bidang
                    </button>
                  )}

                  {kasbonSubTab === "anggota" && (
                    <button
                      onClick={() => {
                        setMemberToEdit(null);
                        setIsMemberModalOpen(true);
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Tambah Anggota Pegawai
                    </button>
                  )}
                </div>
              </div>

              {/* Sub-tab Pills */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs">
                <button
                  type="button"
                  onClick={() => setKasbonSubTab("tagihan")}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-medium transition ${
                    kasbonSubTab === "tagihan"
                      ? "bg-slate-900 text-white font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Daftar Tagihan Kasbon ({receivablesList.filter((r) => r.status === "belum_lunas").length})
                </button>

                <button
                  type="button"
                  onClick={() => setKasbonSubTab("bidang")}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-medium transition ${
                    kasbonSubTab === "bidang"
                      ? "bg-slate-900 text-white font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  Data Ruang / Bidang ({departmentsList.length})
                </button>

                <button
                  type="button"
                  onClick={() => setKasbonSubTab("anggota")}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl font-medium transition ${
                    kasbonSubTab === "anggota"
                      ? "bg-slate-900 text-white font-semibold"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Data Anggota Pegawai ({membersList.length})
                </button>
              </div>
            </div>

            {/* SUB-VIEW 1: TAGIHAN KASBON */}
            {kasbonSubTab === "tagihan" && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                      <tr>
                        <th className="p-3">No. Transaksi</th>
                        <th className="p-3">Tipe Peminjam</th>
                        <th className="p-3">Nama Peminjam / Ruang</th>
                        <th className="p-3 text-right">Total Kasbon</th>
                        <th className="p-3 text-right">Sudah Dibayar</th>
                        <th className="p-3 text-right">Sisa Piutang</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-center">Aksi / Cetak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {receivablesList.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="p-6 text-center text-slate-400">
                            Tidak ada data kasbon
                          </td>
                        </tr>
                      ) : (
                        receivablesList.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-slate-800">{rec.noTransaksi}</td>
                            <td className="p-3 capitalize">{rec.borrowerType.replace("_", " ")}</td>
                            <td className="p-3 font-semibold text-slate-800">
                              {rec.borrowerType === "anggota"
                                ? `${rec.memberNama} (NIP: ${rec.memberNip})`
                                : `${rec.departmentNama} (PJ: ${rec.departmentPj})`}
                            </td>
                            <td className="p-3 text-right font-mono">{formatRupiah(rec.totalPiutang)}</td>
                            <td className="p-3 text-right font-mono text-emerald-700">
                              {formatRupiah(rec.totalTerbayar)}
                            </td>
                            <td className="p-3 text-right font-mono font-bold text-amber-700">
                              {formatRupiah(rec.sisaPiutang)}
                            </td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  rec.status === "lunas"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : rec.status === "void"
                                    ? "bg-slate-100 text-slate-500"
                                    : "bg-amber-100 text-amber-900"
                                }`}
                              >
                                {rec.status === "belum_lunas" ? "Belum Lunas" : rec.status}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const data = await getTransactionReceiptDataAction(rec.transactionId);
                                    if (data) {
                                      setReceiptData(data);
                                    }
                                  }}
                                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 font-medium text-xs transition shadow-2xs"
                                  title="Cetak Faktur Penjualan / Dokumen Kasbon"
                                >
                                  <Printer className="h-3 w-3" />
                                  <span>{rec.borrowerType === "ruang_bidang" ? "Faktur" : "Struk"}</span>
                                </button>
                                {rec.status === "belum_lunas" && (
                                  <button
                                    onClick={() => setSelectedReceivableToPay(rec)}
                                    className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-xs transition"
                                  >
                                    Bayar
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-VIEW 2: DATA RUANG / BIDANG */}
            {kasbonSubTab === "bidang" && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                      <tr>
                        <th className="p-3">ID</th>
                        <th className="p-3">Nama Ruang / Bidang</th>
                        <th className="p-3">Penanggung Jawab (PJ)</th>
                        <th className="p-3">No. HP / WA</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {departmentsList.map((dept) => (
                        <tr key={dept.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono text-slate-400">#{dept.id}</td>
                          <td className="p-3 font-semibold text-slate-900">{dept.namaRuang}</td>
                          <td className="p-3 text-slate-700">{dept.penanggungJawab}</td>
                          <td className="p-3 font-mono text-slate-500">{dept.noHpPj || "-"}</td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                              Aktif
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setDepartmentToEdit(dept);
                                setIsDepartmentModalOpen(true);
                              }}
                              className="text-[11px] font-semibold text-emerald-700 hover:underline"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-VIEW 3: DATA ANGGOTA PEGAWAI */}
            {kasbonSubTab === "anggota" && (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                      <tr>
                        <th className="p-3">NIP Pegawai</th>
                        <th className="p-3">Nama Anggota</th>
                        <th className="p-3">Unit Kerja / Seksi</th>
                        <th className="p-3">No. HP / WA</th>
                        <th className="p-3 text-center">Status</th>
                        <th className="p-3 text-center">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {membersList.map((mem) => (
                        <tr key={mem.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-slate-700">{mem.nip}</td>
                          <td className="p-3 font-semibold text-slate-900">{mem.nama}</td>
                          <td className="p-3 text-slate-600">{mem.unitKerja || "-"}</td>
                          <td className="p-3 font-mono text-slate-500">{mem.noHp || "-"}</td>
                          <td className="p-3 text-center">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                              Aktif
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setMemberToEdit(mem);
                                setIsMemberModalOpen(true);
                              }}
                              className="text-[11px] font-semibold text-emerald-700 hover:underline"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: BUKU KAS KOPERASI */}
        {activeTab === "buku_kas" && (
          <div className="h-[calc(100vh-84px)] overflow-y-auto space-y-4">
            {/* Header Card */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="p-2 rounded-xl bg-emerald-100 text-emerald-800">
                    <BookOpen className="w-5 h-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-slate-800">Buku Kas Koperasi</h2>
                    <p className="text-xs text-slate-500">
                      Pencatatan mutasi kas dan pengambilan uang cash hasil penjualan oleh pengelola
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => refreshAppData()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition"
                  title="Segarkan data kas"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>

                <button
                  onClick={() => setIsManualCashInModalOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Catat Kas Masuk
                </button>

                <button
                  onClick={() => setIsCashWithdrawalModalOpen(true)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs transition"
                >
                  <ArrowDownCircle className="h-4 w-4" />
                  Catat Pengambilan Cash (Pengelola)
                </button>
              </div>
            </div>

            {/* Ringkasan Arus Kas Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
              {/* Card 1: Saldo Kas */}
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 shadow-xs relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">
                    Saldo Kas Tunai Saat Ini
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-200/60 flex items-center justify-center text-emerald-800">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl font-mono font-extrabold text-emerald-950 mt-2">
                  {formatRupiah(cashLedgerSummary?.saldoKasKoperasi || 0)}
                </div>
                <div className="text-[10px] text-emerald-700 mt-1">
                  Total Masuk dikurangi Pengambilan Pengelola
                </div>
              </div>

              {/* Card 2: Total Kas Masuk */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total Kas Masuk Penjualan
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <ArrowUpCircle className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl font-mono font-bold text-slate-900 mt-2">
                  {formatRupiah(cashLedgerSummary?.totalKasMasuk || 0)}
                </div>
                <div className="text-[10px] text-slate-400 mt-1 truncate">
                  POS: {formatRupiah(cashLedgerSummary?.totalKasMasukPenjualan || 0)} • Kasbon: {formatRupiah(cashLedgerSummary?.totalKasMasukKasbon || 0)}
                </div>
              </div>

              {/* Card 3: Total Pengambilan Pengelola */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Total Pengambilan Pengelola
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center text-rose-700">
                    <ArrowDownCircle className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl font-mono font-bold text-rose-700 mt-2">
                  {formatRupiah(cashLedgerSummary?.totalPengambilanPengelola || 0)}
                </div>
                <div className="text-[10px] text-slate-400 mt-1">
                  Uang cash hasil penjualan yang telah ditarik
                </div>
              </div>

              {/* Card 4: Pengambilan Hari Ini */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    Pengambilan Hari Ini
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-700">
                    <Calendar className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-xl font-mono font-bold text-slate-900 mt-2">
                  {formatRupiah(cashLedgerSummary?.pengambilanHariIni || 0)}
                </div>
                <div className="text-[10px] text-slate-400 mt-1 truncate">
                  Penjualan Tunai Hari Ini: {formatRupiah(cashLedgerSummary?.penjualanTunaiHariIni || 0)}
                </div>
              </div>
            </div>

            {/* Filter & Toolbar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 w-full md:w-auto">
                <button
                  onClick={() => setCashFilterJenis("semua")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    cashFilterJenis === "semua"
                      ? "bg-slate-900 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Semua Mutasi ({cashLedgerList.length})
                </button>
                <button
                  onClick={() => setCashFilterJenis("keluar")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    cashFilterJenis === "keluar"
                      ? "bg-rose-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Pengambilan Pengelola ({cashLedgerList.filter((x) => x.jenis === "keluar").length})
                </button>
                <button
                  onClick={() => setCashFilterJenis("masuk")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                    cashFilterJenis === "masuk"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  Kas Masuk ({cashLedgerList.filter((x) => x.jenis === "masuk").length})
                </button>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari bukti, nama pengelola, keterangan..."
                  value={cashSearchQuery}
                  onChange={(e) => setCashSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-1.5 rounded-xl border border-slate-300 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden bg-slate-50 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Data Table Buku Kas */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="p-3">No. Bukti</th>
                      <th className="p-3">Waktu & Tanggal</th>
                      <th className="p-3 text-center">Jenis</th>
                      <th className="p-3">Pengelola / Penerima</th>
                      <th className="p-3">Keperluan / Keterangan</th>
                      <th className="p-3">Petugas Kasir</th>
                      <th className="p-3 text-right">Nominal (Rp)</th>
                      <th className="p-3 text-center">Aksi / Cetak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCashLedger.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400">
                          <BookOpen className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="font-semibold text-slate-600">Belum ada catatan mutasi buku kas</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            Klik tombol &quot;Catat Pengambilan Cash&quot; untuk mencatat penarikan uang hasil penjualan oleh pengelola.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredCashLedger.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-slate-800">
                            {item.noBukti}
                          </td>
                          <td className="p-3 text-slate-600 font-mono text-[11px]">
                            {new Date(item.tanggal).toLocaleString("id-ID", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </td>
                          <td className="p-3 text-center">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 ${
                                item.jenis === "keluar"
                                  ? "bg-rose-100 text-rose-800"
                                  : "bg-emerald-100 text-emerald-800"
                              }`}
                            >
                              {item.jenis === "keluar" ? (
                                <>
                                  <ArrowDownCircle className="w-3 h-3" />
                                  Kas Keluar
                                </>
                              ) : (
                                <>
                                  <ArrowUpCircle className="w-3 h-3" />
                                  Kas Masuk
                                </>
                              )}
                            </span>
                          </td>
                          <td className="p-3 font-semibold text-slate-900">
                            {item.namaPengelola || "-"}
                          </td>
                          <td className="p-3 text-slate-700 max-w-xs truncate" title={item.keterangan}>
                            {item.keterangan}
                            {item.shiftId && (
                              <span className="block text-[10px] text-slate-400 font-mono">
                                Laci Shift #{item.shiftId}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-slate-600">
                            {item.petugasNama}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-sm">
                            <span
                              className={
                                item.jenis === "keluar" ? "text-rose-600" : "text-emerald-700"
                              }
                            >
                              {item.jenis === "keluar" ? "- " : "+ "}
                              {formatRupiah(item.nominal)}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setCashSlipToPrint(item);
                                setIsCashSlipModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[11px] font-semibold shadow-2xs transition"
                            >
                              <Printer className="w-3.5 h-3.5 text-slate-500" />
                              Cetak Slip
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: MASTER BARANG & JASA */}
        {activeTab === "products" && (
          <div className="h-[calc(100vh-84px)] overflow-y-auto space-y-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-800">Katalog Barang ATK & Jasa Fotocopy</h2>
                  <p className="text-xs text-slate-500">
                    Kelola daftar barang, satuan, HPP, margin keuntungan, dan stok fisik ({productsList.length} total item)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => {
                      setImportExportTab("template");
                      setIsImportExportOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition"
                    title="Unduh Format Template Excel/CSV Kosong"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                    Unduh Template
                  </button>

                  <button
                    onClick={() => {
                      setImportExportTab("export");
                      setIsImportExportOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs transition"
                    title="Ekspor Data ke Excel atau CSV"
                  >
                    <Download className="h-4 w-4 text-emerald-600" />
                    Ekspor
                  </button>

                  <button
                    onClick={() => {
                      setImportExportTab("import");
                      setIsImportExportOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 text-xs font-semibold shadow-2xs transition"
                    title="Impor Data dari Excel atau CSV"
                  >
                    <Upload className="h-4 w-4 text-blue-600" />
                    Impor Data
                  </button>

                  <button
                    onClick={() => {
                      setProductToEdit(null);
                      setIsProductModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition"
                  >
                    <Plus className="h-4 w-4" />
                    Tambah Barang / Jasa
                  </button>
                </div>
              </div>

              {/* Filter controls */}
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
                <div className="flex-1 min-w-[200px] relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Cari SKU, Barcode, atau Nama Produk / Jasa..."
                    className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 bg-slate-50"
                  />
                  {catalogSearch && (
                    <button
                      onClick={() => setCatalogSearch("")}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="w-auto">
                  <select
                    value={catalogJenisFilter}
                    onChange={(e) => setCatalogJenisFilter(e.target.value)}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="all">Semua Jenis</option>
                    <option value="barang">Barang Fisik (ATK)</option>
                    <option value="jasa">Jasa (Fotocopy/Cetak)</option>
                  </select>
                </div>

                <div className="w-auto">
                  <select
                    value={catalogCategoryFilter}
                    onChange={(e) => setCatalogCategoryFilter(e.target.value)}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="all">Semua Kategori</option>
                    {categoriesList.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="text-[11px] text-slate-500 font-medium ml-auto">
                  Menampilkan {filteredCatalog.length} dari {productsList.length} produk
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="p-3">SKU / Barcode</th>
                      <th className="p-3">Nama Produk / Jasa</th>
                      <th className="p-3">Kategori</th>
                      <th className="p-3">Jenis</th>
                      <th className="p-3 text-right">Harga Beli (HPP)</th>
                      <th className="p-3 text-right">Harga Jual</th>
                      <th className="p-3 text-center">Stok Fisik</th>
                      <th className="p-3 text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCatalog.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-400">
                          Tidak ada produk atau jasa yang cocok dengan filter pencarian.
                        </td>
                      </tr>
                    ) : (
                      filteredCatalog.map((p) => {
                        const isJasa = p.jenis === "jasa";
                        const katName = categoriesList.find((c) => c.id === p.kategoriId)?.nama || "-";
                        return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono text-slate-700">
                              <span className="font-bold">{p.sku}</span>
                              {p.barcode && <span className="block text-[10px] text-slate-400">{p.barcode}</span>}
                            </td>
                            <td className="p-3 font-semibold text-slate-900">{p.nama}</td>
                            <td className="p-3 text-slate-500">{katName}</td>
                            <td className="p-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  isJasa ? "bg-blue-100 text-blue-800" : "bg-emerald-100 text-emerald-800"
                                }`}
                              >
                                {p.jenis}
                              </span>
                            </td>
                            <td className="p-3 text-right font-mono text-slate-600">
                              {formatRupiah(p.hargaBeli)}
                            </td>
                            <td className="p-3 text-right font-mono font-bold text-slate-900">
                              {formatRupiah(p.hargaJual)}
                            </td>
                            <td className="p-3 text-center font-mono">
                              {isJasa ? (
                                <span className="text-slate-400 italic">Tanpa Stok</span>
                              ) : (
                                <span
                                  className={`font-bold ${
                                    p.stok <= 0
                                      ? "text-red-600"
                                      : p.stok <= p.stokMinimum
                                      ? "text-amber-600"
                                      : "text-slate-800"
                                  }`}
                                >
                                  {p.stok} {p.satuan}
                                </span>
                              )}
                            </td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => {
                                  setProductToEdit(p);
                                  setIsProductModalOpen(true);
                                }}
                                className="text-[11px] font-semibold text-emerald-700 hover:underline"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SHIFT & KAS */}
        {activeTab === "shifts" && (
          <div className="h-[calc(100vh-84px)] overflow-y-auto space-y-4">
            {/* Active Shift Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                  Status Shift Kasir Saat Ini
                </span>
                <div className="flex items-center gap-3 mt-1">
                  <span
                    className={`text-lg font-bold ${
                      activeShift ? "text-emerald-700" : "text-amber-700"
                    }`}
                  >
                    {activeShift ? "Shift Sedang Berjalan (Buka)" : "Tidak Ada Shift Aktif (Tutup)"}
                  </span>
                  {activeShift && (
                    <span className="text-xs text-slate-400 font-mono">
                      Dibuka: {new Date(activeShift.waktuBuka).toLocaleTimeString("id-ID")}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activeShift ? (
                  <>
                    <button
                      onClick={() => setShiftModalMode("cash_movement")}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
                    >
                      Catat Kas Masuk / Keluar
                    </button>
                    <button
                      onClick={() => setShiftModalMode("close")}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-xs font-semibold text-white shadow-xs transition"
                    >
                      Tutup Shift Kasir
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setShiftModalMode("open")}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold text-white shadow-xs transition"
                  >
                    Buka Shift Kasir Baru
                  </button>
                )}
              </div>
            </div>

            {/* Shift History Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="p-4 border-b border-slate-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Riwayat Shift Kasir
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-semibold">
                    <tr>
                      <th className="p-3">ID Shift</th>
                      <th className="p-3">Waktu Buka</th>
                      <th className="p-3">Waktu Tutup</th>
                      <th className="p-3 text-right">Modal Awal</th>
                      <th className="p-3 text-right">Kas Sistem</th>
                      <th className="p-3 text-right">Kas Fisik</th>
                      <th className="p-3 text-right">Selisih</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shiftHistoryList.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-slate-800">#{s.id}</td>
                        <td className="p-3 text-slate-600">{new Date(s.waktuBuka).toLocaleString("id-ID")}</td>
                        <td className="p-3 text-slate-600">
                          {s.waktuTutup ? new Date(s.waktuTutup).toLocaleString("id-ID") : "-"}
                        </td>
                        <td className="p-3 text-right font-mono">{formatRupiah(s.modalAwal)}</td>
                        <td className="p-3 text-right font-mono">{formatRupiah(s.totalKasSistem || 0)}</td>
                        <td className="p-3 text-right font-mono">
                          {s.totalKasFisik ? formatRupiah(s.totalKasFisik) : "-"}
                        </td>
                        <td className="p-3 text-right font-mono font-bold">
                          {s.selisihKas !== null && s.selisihKas !== undefined
                            ? formatRupiah(s.selisihKas)
                            : "-"}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              s.status === "buka"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ALL MODALS & DIALOGS */}
      {isCheckoutOpen && (
        <PosCheckoutModal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          cart={cart}
          subtotal={cartSubtotal}
          members={membersList}
          departments={departmentsList}
          kasirName={currentUser.nama}
          settings={settings}
          onSuccess={(receipt) => {
            setCart([]);
            setReceiptData(receipt);
            refreshAppData();
          }}
        />
      )}

      {receiptData && (
        <ReceiptPrint
          receipt={receiptData}
          onClose={() => setReceiptData(null)}
          members={membersList}
          departments={departmentsList}
        />
      )}

      {shiftModalMode && (
        <ShiftModal
          isOpen={!!shiftModalMode}
          mode={shiftModalMode}
          activeShift={activeShift}
          onClose={() => setShiftModalMode(null)}
          onSuccess={refreshAppData}
        />
      )}

      {isProductModalOpen && (
        <ProductModal
          isOpen={isProductModalOpen}
          productToEdit={productToEdit}
          categories={categoriesList}
          onClose={() => {
            setIsProductModalOpen(false);
            setProductToEdit(null);
          }}
          onSuccess={refreshAppData}
        />
      )}

      {isImportExportOpen && (
        <ProductImportExportModal
          isOpen={isImportExportOpen}
          onClose={() => setIsImportExportOpen(false)}
          products={productsList}
          categories={categoriesList}
          defaultTab={importExportTab}
          onImportSuccess={async () => {
            await refreshAppData();
          }}
        />
      )}

      {selectedReceivableToPay && (
        <KasbonPayModal
          isOpen={!!selectedReceivableToPay}
          receivable={selectedReceivableToPay}
          onClose={() => setSelectedReceivableToPay(null)}
          onSuccess={refreshAppData}
        />
      )}

      {transactionToVoid && (
        <VoidModal
          isOpen={!!transactionToVoid}
          transaction={transactionToVoid}
          onClose={() => setTransactionToVoid(null)}
          onSuccess={refreshAppData}
        />
      )}

      {isDepartmentModalOpen && (
        <DepartmentModal
          isOpen={isDepartmentModalOpen}
          departmentToEdit={departmentToEdit}
          onClose={() => {
            setIsDepartmentModalOpen(false);
            setDepartmentToEdit(null);
          }}
          onSuccess={refreshAppData}
        />
      )}

      {isMemberModalOpen && (
        <MemberModal
          isOpen={isMemberModalOpen}
          memberToEdit={memberToEdit}
          onClose={() => {
            setIsMemberModalOpen(false);
            setMemberToEdit(null);
          }}
          onSuccess={refreshAppData}
        />
      )}

      {isCashWithdrawalModalOpen && (
        <CashWithdrawalModal
          isOpen={isCashWithdrawalModalOpen}
          activeShiftId={activeShift?.id}
          saldoKasTersedia={cashLedgerSummary?.saldoKasKoperasi || 0}
          onClose={() => setIsCashWithdrawalModalOpen(false)}
          onSuccess={(newItem) => {
            refreshAppData();
            setCashSlipToPrint(newItem);
            setIsCashSlipModalOpen(true);
          }}
        />
      )}

      {isManualCashInModalOpen && (
        <ManualCashInModal
          isOpen={isManualCashInModalOpen}
          activeShiftId={activeShift?.id}
          onClose={() => setIsManualCashInModalOpen(false)}
          onSuccess={() => {
            refreshAppData();
          }}
        />
      )}

      {isCashSlipModalOpen && cashSlipToPrint && (
        <CashSlipPrint
          isOpen={isCashSlipModalOpen}
          item={cashSlipToPrint}
          settings={settings}
          onClose={() => {
            setIsCashSlipModalOpen(false);
            setCashSlipToPrint(null);
          }}
        />
      )}
    </div>
  );
}
