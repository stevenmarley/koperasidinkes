"use client";

import React, { useState, useEffect } from "react";
import { X, UserCheck, AlertCircle } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import { saveMemberAction } from "@/app/actions";
import type { Member } from "@/lib/db/schema";

interface MemberModalProps {
  isOpen: boolean;
  memberToEdit?: Member | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const MemberModal: React.FC<MemberModalProps> = ({
  isOpen,
  memberToEdit,
  onClose,
  onSuccess,
}) => {
  const [nip, setNip] = useState("");
  const [nama, setNama] = useState("");
  const [unitKerja, setUnitKerja] = useState("");
  const [noHp, setNoHp] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (memberToEdit) {
      setNip(memberToEdit.nip);
      setNama(memberToEdit.nama);
      setUnitKerja(memberToEdit.unitKerja || "");
      setNoHp(memberToEdit.noHp || "");
    } else {
      setNip("");
      setNama("");
      setUnitKerja("");
      setNoHp("");
    }
    setErrorMsg(null);
  }, [memberToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nip.trim()) {
      setErrorMsg("NIP pegawai wajib diisi");
      return;
    }
    if (!nama.trim()) {
      setErrorMsg("Nama anggota wajib diisi");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await saveMemberAction(
        {
          nip,
          nama,
          unitKerja,
          noHp,
        },
        !!memberToEdit,
        memberToEdit?.id
      );

      if (!res.success) throw new Error(res.error || "Gagal menyimpan data anggota");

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
            <UserCheck className="h-5 w-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800">
              {memberToEdit ? "Edit Anggota Pegawai" : "Tambah Anggota Pegawai Baru"}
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
              Nomor Induk Pegawai (NIP) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={nip}
              onChange={(e) => setNip(e.target.value)}
              placeholder="Contoh: 198501152010011002"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-mono focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Lengkap Pegawai <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: dr. Hendra Wijaya, Sp.A"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Unit Kerja / Bidang
            </label>
            <input
              type="text"
              value={unitKerja}
              onChange={(e) => setUnitKerja(e.target.value)}
              placeholder="Contoh: Bidang Pelayanan Kesehatan"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor WhatsApp / HP
            </label>
            <input
              type="text"
              value={noHp}
              onChange={(e) => setNoHp(e.target.value)}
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
              {loading ? "Menyimpan..." : "Simpan Anggota"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
