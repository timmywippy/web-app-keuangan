"use client";

import { useMemo } from "react";
import type { Transaction } from "@/lib/types";
import type { Ringkasan } from "@/lib/summary";
import { bulanDari } from "@/lib/summary";
import { formatAngka, formatBulan, formatRupiah, todayISO } from "@/lib/format";
import BufferBar from "./BufferBar";

interface Props {
  ringkasan: Ringkasan;
  transactions: Transaction[];
  terenkripsi: boolean;
}

function bulanSebelum(bulan: string): string {
  const [tahun, nomor] = bulan.split("-").map(Number);
  if (!tahun || !nomor) return bulan;
  const total = tahun * 12 + (nomor - 1) - 1;
  const tahunBaru = Math.floor(total / 12);
  const bulanBaru = (total % 12) + 1;
  return `${tahunBaru}-${String(bulanBaru).padStart(2, "0")}`;
}

/** Nilai bersih (masuk - keluar) untuk beberapa bulan terakhir, terlama dulu. */
function deretBulanan(transactions: Transaction[], sampai: string, jumlah: number): number[] {
  const hasil: number[] = [];
  let kunci = sampai;
  for (let i = 0; i < jumlah; i += 1) {
    let masuk = 0;
    let keluar = 0;
    for (const tx of transactions) {
      if (bulanDari(tx.date) !== kunci) continue;
      if (tx.type === "masuk") masuk += tx.amount;
      else keluar += tx.amount;
    }
    hasil.unshift(masuk - keluar);
    kunci = bulanSebelum(kunci);
  }
  return hasil;
}

export default function HeroSaldo({ ringkasan, transactions, terenkripsi }: Props) {
  const bulanIni = bulanDari(todayISO());
  const bulanLalu = useMemo(() => bulanSebelum(bulanIni), [bulanIni]);

  const data = useMemo(() => {
    const hitung = (kunci: string) => {
      let masuk = 0;
      let keluar = 0;
      let jumlah = 0;
      for (const tx of transactions) {
        if (bulanDari(tx.date) !== kunci) continue;
        if (tx.type === "masuk") masuk += tx.amount;
        else keluar += tx.amount;
        jumlah += 1;
      }
      return { masuk, keluar, jumlah, net: masuk - keluar };
    };
    return {
      ini: hitung(bulanIni),
      lalu: hitung(bulanLalu),
      deret: deretBulanan(transactions, bulanIni, 6),
    };
  }, [bulanIni, bulanLalu, transactions]);

  const selisih = data.ini.net - data.lalu.net;
  const maksDeret = Math.max(...data.deret.map(Math.abs), 1);

  return (
    <section className="kartu-melayang relative overflow-hidden p-5 sm:p-6">
      <div
        className="pointer-events-none absolute -right-20 -top-24 h-60 w-60 rounded-full opacity-20"
        style={{ background: "radial-gradient(circle, var(--brand), transparent 70%)" }}
      />
      <div className="relative flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="label-kecil">Saldo gabungan</p>
          <p
            className="angka mt-1 text-3xl font-semibold tracking-tight sm:text-[2.6rem] sm:leading-tight"
            style={{ color: ringkasan.total.saldo < 0 ? "var(--keluar)" : "var(--text)" }}
          >
            {formatRupiah(ringkasan.total.saldo)}
          </p>
          <p className="mt-1.5 text-xs teks-lembut">
            {ringkasan.total.jumlah} transaksi tercatat
            {ringkasan.total.jumlah > 0 ? ` · ${formatBulan(bulanIni)}: ${data.ini.jumlah} transaksi` : ""}
          </p>
        </div>

        <div className="flex flex-col items-end gap-2.5">
          <span className="pil" style={{ background: "var(--surface-3)", color: "var(--text-lembut)" }}>
            <svg viewBox="0 0 20 20" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="4.5" y="9" width="11" height="7.5" rx="2" />
              <path d="M7.2 9V7a2.8 2.8 0 015.6 0v2" />
            </svg>
            {terenkripsi ? "Terenkripsi lokal" : "Tanpa enkripsi"}
          </span>
          <div className="flex items-end gap-[3px]" aria-hidden="true">
            {data.deret.map((nilai, indeks) => (
              <span
                key={indeks}
                className="w-1.5 rounded-full transition-all"
                style={{
                  height: `${Math.max(4, (Math.abs(nilai) / maksDeret) * 28)}px`,
                  background: nilai >= 0 ? "var(--masuk)" : "var(--keluar)",
                  opacity: indeks === data.deret.length - 1 ? 1 : 0.45,
                }}
              />
            ))}
          </div>
          <p className="text-[10px] teks-muted">arus bersih 6 bulan terakhir</p>
        </div>
      </div>

      <div className="relative mt-5 grid gap-3 sm:grid-cols-3">
        <div className="kartu-lunak px-3.5 py-3">
          <p className="label-kecil">Masuk · {formatBulan(bulanIni)}</p>
          <p className="angka mt-1 text-base font-semibold" style={{ color: "var(--masuk)" }}>
            {formatRupiah(data.ini.masuk)}
          </p>
        </div>
        <div className="kartu-lunak px-3.5 py-3">
          <p className="label-kecil">Keluar · {formatBulan(bulanIni)}</p>
          <p className="angka mt-1 text-base font-semibold" style={{ color: "var(--keluar)" }}>
            {formatRupiah(data.ini.keluar)}
          </p>
        </div>
        <div className="kartu-lunak px-3.5 py-3">
          <p className="label-kecil">Selisih vs bulan lalu</p>
          <p
            className="angka mt-1 text-base font-semibold"
            style={{ color: selisih >= 0 ? "var(--masuk)" : "var(--keluar)" }}
          >
            {selisih >= 0 ? "▲" : "▼"} Rp {formatAngka(Math.abs(selisih))}
          </p>
        </div>
      </div>

      <div className="relative mt-5">
        <BufferBar masuk={ringkasan.total.masuk} keluar={ringkasan.total.keluar} keterangan />
      </div>
    </section>
  );
}
