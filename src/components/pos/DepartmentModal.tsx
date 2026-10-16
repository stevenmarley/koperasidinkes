"use client";

import React, { useState, useEffect } from "react";
import { X, Building2, AlertCircle } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { saveDepartmentAction } from "@/app/actions";
import type { Department } from "@/lib/db/schema";

interface DepartmentModalProps {
  isOpen: boolean;
  departmentToEdit?: Department | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const DepartmentModal: React.FC<DepartmentModalProps> = ({
  isOpen,
  departmentToEdit,
  onClose,
  onSuccess,
}) => {
  const [namaRuang, setNamaRuang] = useState("");
  const [penanggungJawab, setPenanggungJawab] = useState("");
  const [noHpPj, setNoHpPj] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (departmentToEdit) {
      setNamaRuang(departmentToEdit.namaRuang);
      setPenanggungJawab(departmentToEdit.penanggungJawab);
      setNoHpPj(departmentToEdit.noHpPj || "");
    } else {
      setNamaRuang("");
      setPenanggungJawab("");
      setNoHpPj("");
    }
    setErrorMsg(null);
  }, [departmentToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaRuang.trim()) {
      setErrorMsg("Nama ruang / bidang wajib diisi");
      return;
    }
    if (!penanggungJawab.trim()) {
      setErrorMsg("Nama penanggung jawab wajib diisi");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await saveDepartmentAction(
        {
          namaRuang,
          penanggungJawab,
          noHpPj,
        },
        !!departmentToEdit,
        departmentToEdit?.id
      );

      if (!res.success) throw new Error(res.error || "Gagal menyimpan ruang/bidang");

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
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800">
              {departmentToEdit ? "Edit Ruang / Bidang" : "Tambah Ruang / Bidang Baru"}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition"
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Ruang / Bidang / Seksi <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={namaRuang}
              onChange={(e) => setNamaRuang(e.target.value)}
              placeholder="Contoh: Bidang Sumber Daya Kesehatan (SDK)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Penanggung Jawab (PJ) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={penanggungJawab}
              onChange={(e) => setPenanggungJawab(e.target.value)}
              placeholder="Contoh: dr. Bambang Sutrisno, SKM"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor HP / WhatsApp Penanggung Jawab
            </label>
            <input
              type="text"
              value={noHpPj}
              onChange={(e) => setNoHpPj(e.target.value)}
              placeholder="Contoh: 081234567890"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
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
              {loading ? "Menyimpan..." : "Simpan Ruang / Bidang"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
