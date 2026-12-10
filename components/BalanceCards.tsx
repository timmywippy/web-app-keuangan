"use client";

import type { Ringkasan } from "@/lib/summary";
import { formatRupiah } from "@/lib/format";
import BufferBar from "./BufferBar";

interface Props {
  ringkasan: Ringkasan;
}

const WARNA_BUKU: Record<string, string> = {
  Bisnis: "#0ea5e9",
  Pribadi: "#8b5cf6",
  "Total gabungan": "#10b981",
};

export default function BalanceCards({ ringkasan }: Props) {
  const kartu = [
    {
      judul: "Bisnis",
      saldo: ringkasan.perBuku.bisnis.saldo,
      masuk: ringkasan.perBuku.bisnis.masuk,
      keluar: ringkasan.perBuku.bisnis.keluar,
      jumlah: ringkasan.perBuku.bisnis.jumlah,
    },
    {
      judul: "Pribadi",
      saldo: ringkasan.perBuku.pribadi.saldo,
      masuk: ringkasan.perBuku.pribadi.masuk,
      keluar: ringkasan.perBuku.pribadi.keluar,
      jumlah: ringkasan.perBuku.pribadi.jumlah,
    },
    {
      judul: "Total gabungan",
      saldo: ringkasan.total.saldo,
      masuk: ringkasan.total.masuk,
      keluar: ringkasan.total.keluar,
      jumlah: ringkasan.total.jumlah,
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {kartu.map((item) => {
        const warna = WARNA_BUKU[item.judul] ?? "var(--brand)";
        return (
          <section key={item.judul} className="kartu p-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: warna }} />
                <span className="text-sm font-semibold tracking-tight">{item.judul}</span>
              </span>
              <span className="angka text-[11px] teks-muted">{item.jumlah} transaksi</span>
            </div>

            <p
              className="angka mt-3 text-2xl font-semibold tracking-tight"
              style={{ color: item.saldo < 0 ? "var(--keluar)" : "var(--text)" }}
            >
              {formatRupiah(item.saldo)}
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <p className="teks-muted">Masuk</p>
                <p className="angka font-semibold" style={{ color: "var(--masuk)" }}>
                  {formatRupiah(item.masuk)}
                </p>
              </div>
              <div>
                <p className="teks-muted">Keluar</p>
                <p className="angka font-semibold" style={{ color: "var(--keluar)" }}>
                  {formatRupiah(item.keluar)}
                </p>
              </div>
            </div>

            <div className="mt-3.5 border-t pt-3.5" style={{ borderColor: "var(--border)" }}>
              <BufferBar masuk={item.masuk} keluar={item.keluar} />
            </div>
          </section>
        );
      })}
    </div>
  );
}
