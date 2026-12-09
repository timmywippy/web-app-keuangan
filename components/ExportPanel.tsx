"use client";

import { useState } from "react";
import type { Transaction } from "@/lib/types";
import { rentangTanggal, unduhCsv, unduhXlsx } from "@/lib/export/exporters";

interface Props {
  /** Seluruh transaksi yang tersimpan. */
  semua: Transaction[];
  /** Transaksi yang sedang tampil di daftar (sudah kena filter). */
  tampil: Transaction[];
  onIsiContoh: () => Promise<void>;
  onKosongkan: () => Promise<void>;
}

export default function ExportPanel({ semua, tampil, onIsiContoh, onKosongkan }: Props) {
  const [sedangEkspor, setSedangEkspor] = useState<"xlsx" | "csv" | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [hanyaTampil, setHanyaTampil] = useState(false);
  const transactions = hanyaTampil ? tampil : semua;
  const kosong = transactions.length === 0;

  async function eksporExcel() {
    if (kosong) return;
    setSedangEkspor("xlsx");
    setPesan(null);
    try {
      await unduhXlsx(transactions);
      setPesan("File Excel dibuat: cek folder Unduhan.");
    } catch {
      setPesan("Gagal membuat file Excel. Coba lagi.");
    } finally {
      setSedangEkspor(null);
    }
  }

  function eksporCsv() {
    if (kosong) return;
    setSedangEkspor("csv");
    setPesan(null);
    try {
      unduhCsv(transactions);
      setPesan("File CSV dibuat: cek folder Unduhan.");
    } catch {
      setPesan("Gagal membuat file CSV. Coba lagi.");
    } finally {
      setSedangEkspor(null);
    }
  }

  async function hapusSemua() {
    const konfirmasi = window.confirm(
      "Hapus semua transaksi yang tersimpan di browser ini? Tindakan ini tidak bisa dibatalkan.",
    );
    if (!konfirmasi) return;
    await onKosongkan();
    setPesan("Semua data lokal sudah dihapus.");
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-base font-semibold text-slate-900">Ekspor &amp; Data</h2>
      <p className="mt-1 text-xs text-slate-500">
        {kosong
          ? "Belum ada data untuk diekspor."
          : `${transactions.length} transaksi siap diekspor (${rentangTanggal(transactions)}).`}
      </p>

      <label className="mt-3 flex items-start gap-2 text-xs text-slate-600">
        <input
          type="checkbox"
          checked={hanyaTampil}
          onChange={(event) => setHanyaTampil(event.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300"
        />
        <span>
          Hanya ekspor yang sedang tampil di daftar ({tampil.length} dari {semua.length}{" "}
          transaksi)
        </span>
      </label>

      <div className="mt-3 space-y-2">
        <button
          type="button"
          onClick={eksporExcel}
          disabled={kosong || sedangEkspor !== null}
          className="w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:opacity-50"
        >
          {sedangEkspor === "xlsx" ? "Menyiapkan..." : "Ekspor Excel (.xlsx)"}
        </button>
        <button
          type="button"
          onClick={eksporCsv}
          disabled={kosong || sedangEkspor !== null}
          className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
        >
          {sedangEkspor === "csv" ? "Menyiapkan..." : "Ekspor CSV (cadangan)"}
        </button>
      </div>

      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="text-xs text-slate-500">
          Data hanya ada di browser ini. Kalau penyimpanan browser dibersihkan, datanya hilang,
          jadi rutin ekspor untuk simpan salinan.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void onIsiContoh()}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
          >
            Isi contoh data
          </button>
          <button
            type="button"
            onClick={hapusSemua}
            className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
          >
            Hapus semua data
          </button>
        </div>
      </div>

      {pesan ? <p className="mt-3 text-xs font-medium text-emerald-700">{pesan}</p> : null}
    </section>
  );
}
