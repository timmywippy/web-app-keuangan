"use client";

import { useRef, useState } from "react";
import type { Transaction } from "@/lib/types";
import { rentangTanggal, unduhCadanganJson, unduhCsv, unduhXlsx } from "@/lib/export/exporters";
import { normalkanDaftar } from "@/lib/storage/localStore";
import { useToast } from "@/lib/ui/toast";

interface Props {
  /** Seluruh transaksi yang tersimpan. */
  semua: Transaction[];
  /** Transaksi yang sedang tampil di daftar (sudah kena filter). */
  tampil: Transaction[];
  onIsiContoh: () => Promise<void>;
  onKosongkan: () => Promise<void>;
  onPulihkan: (data: Transaction[]) => Promise<boolean>;
}

export default function ExportPanel({
  semua,
  tampil,
  onIsiContoh,
  onKosongkan,
  onPulihkan,
}: Props) {
  const { pesan } = useToast();
  const [sedangEkspor, setSedangEkspor] = useState<"xlsx" | "csv" | "json" | null>(null);
  const [hanyaTampil, setHanyaTampil] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const berkasRef = useRef<HTMLInputElement | null>(null);

  const transactions = hanyaTampil ? tampil : semua;
  const kosong = transactions.length === 0;

  async function eksporExcel() {
    if (kosong) return;
    setSedangEkspor("xlsx");
    try {
      await unduhXlsx(transactions);
      pesan("Excel dibuat", { nada: "sukses", detail: `${transactions.length} transaksi` });
    } catch {
      pesan("Gagal membuat file Excel", { nada: "bahaya" });
    } finally {
      setSedangEkspor(null);
    }
  }

  function eksporCsv() {
    if (kosong) return;
    setSedangEkspor("csv");
    try {
      unduhCsv(transactions);
      pesan("CSV dibuat", { nada: "sukses", detail: "pemisah titik-koma" });
    } catch {
      pesan("Gagal membuat file CSV", { nada: "bahaya" });
    } finally {
      setSedangEkspor(null);
    }
  }

  function eksporCadangan() {
    if (kosong) return;
    setSedangEkspor("json");
    try {
      unduhCadanganJson(transactions);
      pesan("Cadangan .json dibuat", { nada: "info", detail: "simpan di tempat aman" });
    } catch {
      pesan("Gagal membuat cadangan", { nada: "bahaya" });
    } finally {
      setSedangEkspor(null);
    }
  }

  async function pulihkan(berkas: File) {
    try {
      const teks = await berkas.text();
      const diurai: unknown = JSON.parse(teks);
      const kandidat =
        diurai && typeof diurai === "object" && !Array.isArray(diurai)
          ? (diurai as { transaksi?: unknown }).transaksi
          : diurai;
      const data = normalkanDaftar(kandidat);
      if (data.length === 0) {
        pesan("Berkas tidak berisi transaksi yang bisa dibaca", { nada: "peringatan" });
        return;
      }
      const berhasil = await onPulihkan(data);
      pesan(berhasil ? "Data dipulihkan" : "Gagal memulihkan data", {
        nada: berhasil ? "sukses" : "bahaya",
        detail: berhasil ? `${data.length} transaksi` : undefined,
      });
    } catch {
      pesan("Berkas cadangan tidak bisa dibaca", { nada: "bahaya" });
    }
  }

  return (
    <section className="kartu p-4">
      <h2 className="text-sm font-semibold tracking-tight">Ekspor &amp; data</h2>
      <p className="mt-1 text-[11px] teks-lembut">
        {kosong
          ? "Belum ada data untuk diekspor."
          : `${transactions.length} transaksi siap diekspor (${rentangTanggal(transactions)}).`}
      </p>

      <label className="mt-3 flex items-start gap-2 text-[11px] teks-lembut">
        <input
          type="checkbox"
          checked={hanyaTampil}
          onChange={(event) => setHanyaTampil(event.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 rounded"
        />
        <span>
          Hanya ekspor yang sedang tampil di daftar ({tampil.length} dari {semua.length} transaksi)
        </span>
      </label>

      <div className="mt-3 space-y-2">
        <button
          type="button"
          onClick={eksporExcel}
          disabled={kosong || sedangEkspor !== null}
          className="tombol-utama w-full"
        >
          {sedangEkspor === "xlsx" ? "Menyiapkan…" : "Ekspor Excel (.xlsx)"}
        </button>
        <button
          type="button"
          onClick={eksporCsv}
          disabled={kosong || sedangEkspor !== null}
          className="tombol-garis w-full"
        >
          {sedangEkspor === "csv" ? "Menyiapkan…" : "Ekspor CSV (cadangan)"}
        </button>
        <button
          type="button"
          onClick={eksporCadangan}
          disabled={kosong || sedangEkspor !== null}
          className="tombol-garis w-full"
        >
          {sedangEkspor === "json" ? "Menyiapkan…" : "Cadangan .json (untuk pulihkan)"}
        </button>
      </div>

      <div className="mt-4 border-t pt-3" style={{ borderColor: "var(--border)" }}>
        <p className="text-[11px] teks-lembut">
          Data hanya ada di browser ini. Rutin ekspor cadangan, apalagi sebelum mengganti browser
          atau menghapus data situs.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <button type="button" className="tombol-halus" onClick={() => void onIsiContoh()}>
            Isi contoh data
          </button>
          <button type="button" className="tombol-halus" onClick={() => berkasRef.current?.click()}>
            Pulihkan dari .json
          </button>
          <button
            type="button"
            className="tombol-halus"
            style={{ background: "var(--keluar-lembut)", color: "var(--keluar)" }}
            onClick={() => setKonfirmasiHapus(true)}
          >
            Hapus semua data
          </button>
        </div>

        {konfirmasiHapus ? (
          <div className="kartu-lunak mt-2 space-y-2 p-3">
            <p className="text-[11px]" style={{ color: "var(--keluar)" }}>
              Semua catatan lokal di browser ini akan dihapus dan tidak bisa dikembalikan.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="tombol-utama flex-1"
                style={{ background: "var(--keluar)", color: "#fff" }}
                onClick={() => {
                  void onKosongkan().then(() => {
                    setKonfirmasiHapus(false);
                    pesan("Semua data lokal dihapus", { nada: "peringatan" });
                  });
                }}
              >
                Ya, hapus
              </button>
              <button type="button" className="tombol-garis" onClick={() => setKonfirmasiHapus(false)}>
                Batal
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <input
        ref={berkasRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(event) => {
          const berkas = event.target.files?.[0];
          if (berkas) void pulihkan(berkas);
          event.target.value = "";
        }}
      />
    </section>
  );
}
