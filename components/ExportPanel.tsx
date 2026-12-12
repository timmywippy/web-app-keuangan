"use client";

import { useRef, useState } from "react";
import type { Book, Transaction } from "@/lib/types";
import { BOOKS, BOOK_LABEL } from "@/lib/types";
import {
  CAKUPAN_LABEL,
  namaBerkas,
  rentangTanggal,
  saringCakupan,
  unduhCadanganJson,
  unduhCsv,
  unduhXlsx,
  type CakupanEkspor,
} from "@/lib/export/exporters";
import { normalkanDaftar } from "@/lib/storage/localStore";
import { useToast } from "@/lib/ui/toast";

interface Props {
  /** Seluruh transaksi yang tersimpan. */
  semua: Transaction[];
  /** Dipanggil setelah cadangan .json jadi, untuk memperbarui pengingat cadangan. */
  onCadanganEkspor?: (jumlah: number) => void;
  /** Transaksi yang sedang tampil di daftar (sudah kena filter). */
  tampil: Transaction[];
  onIsiContoh: () => Promise<void>;
  onKosongkan: () => Promise<void>;
  onPulihkan: (data: Transaction[]) => Promise<boolean>;
}

const OPSI_CAKUPAN: { nilai: CakupanEkspor; label: string }[] = [
  { nilai: "gabungan", label: "Keduanya" },
  { nilai: "bisnis", label: "Bisnis" },
  { nilai: "pribadi", label: "Pribadi" },
];

const KETERANGAN: Record<CakupanEkspor, string> = {
  gabungan: "Excel: satu berkas dengan sheet Transaksi (gabungan) plus sheet terpisah Bisnis dan Pribadi.",
  bisnis: "Excel dan CSV hanya memuat transaksi buku Bisnis.",
  pribadi: "Excel dan CSV hanya memuat transaksi buku Pribadi.",
};

export default function ExportPanel({
  semua,
  tampil,
  onIsiContoh,
  onKosongkan,
  onPulihkan,
  onCadanganEkspor,
}: Props) {
  const { pesan } = useToast();
  const [sedangEkspor, setSedangEkspor] = useState<"xlsx" | "csv" | "json" | null>(null);
  const [cakupan, setCakupan] = useState<CakupanEkspor>("gabungan");
  const [hanyaTampil, setHanyaTampil] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const [terakhir, setTerakhir] = useState<string | null>(null);
  const berkasRef = useRef<HTMLInputElement | null>(null);

  // Dasar ekspor: seluruh data, atau hanya yang sedang tampil di daftar.
  const dasar = hanyaTampil ? tampil : semua;
  // Buku yang dipilih menyaring dasar itu (mis. "Pribadi" saja).
  const transactions = saringCakupan(dasar, cakupan);
  const kosong = transactions.length === 0;

  const jumlahBuku = (buku: Book) => dasar.filter((tx) => tx.book === buku).length;

  async function eksporExcel() {
    if (kosong) return;
    setSedangEkspor("xlsx");
    const nama = namaBerkas("xlsx", cakupan);
    try {
      await unduhXlsx(transactions, cakupan);
      setTerakhir(nama);
      pesan("Excel dibuat", {
        nada: "sukses",
        detail: `${transactions.length} transaksi ${CAKUPAN_LABEL[cakupan]}`,
      });
    } catch {
      pesan("Gagal membuat file Excel", { nada: "bahaya" });
    } finally {
      setSedangEkspor(null);
    }
  }

  function eksporCsv() {
    if (kosong) return;
    setSedangEkspor("csv");
    const nama = namaBerkas("csv", cakupan);
    try {
      unduhCsv(transactions, cakupan);
      setTerakhir(nama);
      pesan("CSV dibuat", {
        nada: "sukses",
        detail: `${transactions.length} transaksi ${CAKUPAN_LABEL[cakupan]}`,
      });
    } catch {
      pesan("Gagal membuat file CSV", { nada: "bahaya" });
    } finally {
      setSedangEkspor(null);
    }
  }

  function eksporCadangan() {
    if (kosong) return;
    setSedangEkspor("json");
    const nama = namaBerkas("json", "gabungan");
    try {
      unduhCadanganJson(semua);
      setTerakhir(nama);
      onCadanganEkspor?.(semua.length);
      pesan("Cadangan .json dibuat", { nada: "info", detail: "bisnis + pribadi" });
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

  const bukuLain = cakupan === "gabungan" ? null : BOOKS.find((item) => item !== cakupan) ?? null;
  const jumlahLain = bukuLain ? jumlahBuku(bukuLain) : 0;

  return (
    <section className="kartu p-4">
      <h2 className="text-sm font-semibold tracking-tight">Ekspor &amp; data</h2>
      <p className="mt-1 text-[11px] teks-lembut">
        {kosong
          ? `Belum ada transaksi ${CAKUPAN_LABEL[cakupan]} untuk diekspor pada pilihan ini.`
          : `${transactions.length} transaksi ${CAKUPAN_LABEL[cakupan]} siap diekspor (${rentangTanggal(transactions)}).`}
      </p>

      <div className="mt-3">
        <span className="label-kecil">Buku yang diekspor</span>
        <div
          className="mt-1.5 flex gap-1 rounded-xl border p-1"
          style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
        >
          {OPSI_CAKUPAN.map((item) => {
            const aktif = item.nilai === cakupan;
            return (
              <button
                key={item.nilai}
                type="button"
                onClick={() => setCakupan(item.nilai)}
                className="flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition"
                style={
                  aktif
                    ? { background: "var(--text)", color: "var(--bg)" }
                    : { color: "var(--text-lembut)" }
                }
                aria-pressed={aktif}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] teks-lembut">{KETERANGAN[cakupan]}</p>
        {bukuLain && jumlahLain > 0 ? (
          <p className="mt-1 text-[11px] teks-muted">
            Buku {BOOK_LABEL[bukuLain]} ({jumlahLain} transaksi) tidak ikut diekspor.
          </p>
        ) : null}
      </div>

      <label className="mt-3 flex items-start gap-2 text-[11px] teks-lembut">
        <input
          type="checkbox"
          checked={hanyaTampil}
          onChange={(event) => setHanyaTampil(event.target.checked)}
          className="mt-0.5 h-3.5 w-3.5 rounded"
        />
        <span>
          Hanya ekspor yang sedang tampil di daftar ({tampil.length} dari {semua.length} transaksi),
          lalu disaring lagi sesuai pilihan buku di atas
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
          disabled={sedangEkspor !== null}
          className="tombol-garis w-full"
        >
          {sedangEkspor === "json" ? "Menyiapkan…" : "Cadangan .json (semua buku)"}
        </button>
        <p className="text-[11px] teks-muted">
          Cadangan <span className="angka">.json</span> selalu memuat kedua buku, karena dipakai
          untuk memulihkan seluruh data. Untuk berkas per buku, pakai Excel atau CSV.
        </p>
        {terakhir ? (
          <p className="text-[11px] teks-lembut">
            Terakhir diekspor: <span className="angka">{terakhir}</span>
          </p>
        ) : null}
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
