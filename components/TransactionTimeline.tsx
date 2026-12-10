"use client";

import { useMemo, useState } from "react";
import type { Transaction } from "@/lib/types";
import { BOOK_LABEL, TYPE_LABEL } from "@/lib/types";
import { formatRupiah, formatRupiahSigned, formatTanggal } from "@/lib/format";

/**
 * "Hover-Preview Timeline" (pola dari recent.design: Portfolio Timeline with Previews).
 *
 * Transaksi dikelompokkan per hari, ditaruh di sepanjang garis waktu vertikal.
 * Di layar lebar, mengarahkan kursor ke satu baris memunculkan kartu pratinjau
 * berisi detail lengkap; di layar kecil, detail dibuka dengan sekali sentuh.
 */

interface Props {
  transactions: Transaction[];
  totalData: number;
  onUbah: (tx: Transaction) => void;
  onHapus: (tx: Transaction) => void;
}

const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

function hariDari(date: string): string {
  const [tahun, bulan, hari] = date.split("-").map(Number);
  if (!tahun || !bulan || !hari) return "";
  return NAMA_HARI[new Date(Date.UTC(tahun, bulan - 1, hari)).getUTCDay()] ?? "";
}

function IkonArus({ masuk }: { masuk: boolean }) {
  return (
    <svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {masuk ? <path d="M10 15V5m0 0L5.5 9.5M10 5l4.5 4.5" /> : <path d="M10 5v10m0 0l4.5-4.5M10 15L5.5 10.5" />}
    </svg>
  );
}

function KartuPratinjau({ tx }: { tx: Transaction }) {
  const masuk = tx.type === "masuk";
  const warna = masuk ? "var(--masuk)" : "var(--keluar)";
  return (
    <div className="kartu-melayang w-60 p-3">
      <div className="flex items-center justify-between">
        <span className={`pil ${masuk ? "pil-masuk" : "pil-keluar"}`}>{TYPE_LABEL[tx.type]}</span>
        <span className="angka text-[10px] teks-muted">
          {new Date(tx.createdAt).toLocaleDateString("id-ID")}
        </span>
      </div>
      <p className="mt-2 text-sm font-semibold">{tx.category}</p>
      <p className="angka mt-0.5 text-base font-semibold" style={{ color: warna }}>
        {masuk ? "+" : "-"}
        {formatRupiah(tx.amount)}
      </p>
      <dl className="mt-2.5 space-y-1 border-t pt-2.5 text-[11px]" style={{ borderColor: "var(--border)" }}>
        <div className="flex justify-between gap-2">
          <dt className="teks-muted">Buku</dt>
          <dd className="font-medium">{BOOK_LABEL[tx.book]}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="teks-muted">Tanggal</dt>
          <dd className="font-medium">{formatTanggal(tx.date)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="teks-muted">Catatan</dt>
          <dd className="max-w-[9rem] truncate text-right font-medium">{tx.note || "-"}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="teks-muted">Diubah</dt>
          <dd className="angka font-medium">
            {new Date(tx.updatedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export default function TransactionTimeline({ transactions, totalData, onUbah, onHapus }: Props) {
  const [bukaId, setBukaId] = useState<string | null>(null);

  const grup = useMemo(() => {
    const peta = new Map<string, Transaction[]>();
    for (const tx of transactions) {
      const daftar = peta.get(tx.date);
      if (daftar) daftar.push(tx);
      else peta.set(tx.date, [tx]);
    }
    return Array.from(peta.entries());
  }, [transactions]);

  if (totalData === 0) {
    return (
      <div className="kartu border-dashed p-10 text-center" style={{ borderStyle: "dashed" }}>
        <p className="text-sm font-semibold">Belum ada transaksi</p>
        <p className="mx-auto mt-1 max-w-sm text-xs teks-lembut">
          Tambah lewat form, atau tekan &ldquo;Isi contoh data&rdquo; di panel Ekspor &amp; Data untuk
          mencoba dulu.
        </p>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="kartu border-dashed p-10 text-center" style={{ borderStyle: "dashed" }}>
        <p className="text-sm font-semibold">Tidak ada yang cocok dengan filter</p>
        <p className="mt-1 text-xs teks-lembut">Coba ubah buku, tipe, bulan, atau kata kunci.</p>
      </div>
    );
  }

  return (
    <section className="kartu overflow-hidden">
      <header className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: "var(--border)" }}>
        <h2 className="text-sm font-semibold tracking-tight">Garis waktu</h2>
        <span className="angka text-[11px] teks-muted">
          {transactions.length} dari {totalData} transaksi
        </span>
      </header>

      <div className="relative px-3 py-3 sm:px-4">
        <span
          aria-hidden="true"
          className="absolute bottom-8 left-[1.6rem] top-8 w-px sm:left-[1.85rem]"
          style={{ background: "var(--border)" }}
        />
        {grup.map(([tanggal, daftar]) => {
          const net = daftar.reduce(
            (jumlah, tx) => jumlah + (tx.type === "masuk" ? tx.amount : -tx.amount),
            0,
          );
          return (
            <div key={tanggal} className="relative">
              <div className="flex items-center justify-between gap-3 py-2 pl-11 sm:pl-12">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold">{formatTanggal(tanggal)}</span>
                  <span className="text-[11px] teks-muted">{hariDari(tanggal)}</span>
                </div>
                <span
                  className="angka text-[11px] font-semibold"
                  style={{ color: net >= 0 ? "var(--masuk)" : "var(--keluar)" }}
                >
                  {formatRupiahSigned(net)}
                </span>
              </div>

              {daftar.map((tx) => {
                const masuk = tx.type === "masuk";
                const warna = masuk ? "var(--masuk)" : "var(--keluar)";
                const terbuka = bukaId === tx.id;
                return (
                  <div key={tx.id} className="group relative">
                    <div className="relative flex items-start gap-3 rounded-xl px-2 py-2.5 transition">
                      <span
                        className="z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border"
                        style={{
                          background: masuk ? "var(--masuk-lembut)" : "var(--keluar-lembut)",
                          color: warna,
                          borderColor: "var(--border)",
                        }}
                      >
                        <IkonArus masuk={masuk} />
                      </span>

                      <button
                        type="button"
                        onClick={() => setBukaId(terbuka ? null : tx.id)}
                        className="min-w-0 flex-1 cursor-pointer text-left lg:cursor-default"
                        aria-expanded={terbuka}
                      >
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold">{tx.category}</span>
                          <span className="pil pil-netral">{BOOK_LABEL[tx.book]}</span>
                          <span
                            className="text-[10px] font-semibold uppercase tracking-wide lg:hidden"
                            style={{ color: warna }}
                          >
                            {TYPE_LABEL[tx.type]}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-xs teks-muted">
                          {tx.note || "Tanpa catatan"}
                        </span>
                      </button>

                      <div className="shrink-0 text-right">
                        <p className="angka text-sm font-semibold" style={{ color: warna }}>
                          {masuk ? "+" : "-"}
                          {formatRupiah(tx.amount)}
                        </p>
                        <div className="mt-1 flex justify-end gap-1.5 lg:opacity-0 lg:transition lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                          <button type="button" className="tombol-halus" onClick={() => onUbah(tx)}>
                            Ubah
                          </button>
                          <button
                            type="button"
                            className="tombol-halus"
                            style={{ background: "var(--keluar-lembut)", color: "var(--keluar)" }}
                            onClick={() => onHapus(tx)}
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>

                    {terbuka ? (
                      <div className="animasi-naik mb-2 ml-11 lg:hidden">
                        <KartuPratinjau tx={tx} />
                      </div>
                    ) : null}

                    <div className="pointer-events-none absolute left-full top-0 z-20 ml-3 hidden opacity-0 transition-opacity duration-150 group-hover:opacity-100 lg:block">
                      <KartuPratinjau tx={tx} />
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}
