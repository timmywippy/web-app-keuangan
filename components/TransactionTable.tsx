"use client";

import type { Transaction } from "@/lib/types";
import { BOOK_LABEL, TYPE_LABEL } from "@/lib/types";
import { formatRupiah, formatTanggal } from "@/lib/format";

interface Props {
  transactions: Transaction[];
  totalData: number;
  onUbah: (tx: Transaction) => void;
  onHapus: (tx: Transaction) => void;
}

/** Tampilan tabel padat: enak dibaca di desktop dan tetap terbaca di ponsel. */
export default function TransactionTable({ transactions, totalData, onUbah, onHapus }: Props) {
  if (totalData === 0 || transactions.length === 0) return null;

  return (
    <section className="kartu overflow-hidden">
      <header
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: "var(--border)" }}
      >
        <h2 className="text-sm font-semibold tracking-tight">Tabel transaksi</h2>
        <span className="angka text-[11px] teks-muted">
          {transactions.length} dari {totalData} transaksi
        </span>
      </header>
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr
              className="border-b text-left"
              style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
            >
              <th className="label-kecil px-4 py-2.5 font-semibold">Tanggal</th>
              <th className="label-kecil px-4 py-2.5 font-semibold">Buku</th>
              <th className="label-kecil px-4 py-2.5 font-semibold">Kategori</th>
              <th className="label-kecil px-4 py-2.5 font-semibold">Catatan</th>
              <th className="label-kecil px-4 py-2.5 text-right font-semibold">Jumlah</th>
              <th className="label-kecil px-4 py-2.5 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => {
              const masuk = tx.type === "masuk";
              return (
                <tr
                  key={tx.id}
                  className="border-b transition last:border-b-0"
                  style={{ borderColor: "var(--border)" }}
                >
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs teks-lembut">
                    {formatTanggal(tx.date)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="pil pil-netral">{BOOK_LABEL[tx.book]}</span>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-medium">{tx.category}</span>
                  </td>
                  <td className="max-w-[16rem] truncate px-4 py-2.5 text-xs teks-muted">
                    {tx.note || "-"}
                  </td>
                  <td
                    className="angka whitespace-nowrap px-4 py-2.5 text-right font-semibold"
                    style={{ color: masuk ? "var(--masuk)" : "var(--keluar)" }}
                  >
                    {masuk ? "+" : "-"}
                    {formatRupiah(tx.amount)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    <button type="button" className="tombol-halus" onClick={() => onUbah(tx)}>
                      Ubah
                    </button>
                    <button
                      type="button"
                      className="tombol-halus ml-1.5"
                      style={{ background: "var(--keluar-lembut)", color: "var(--keluar)" }}
                      onClick={() => onHapus(tx)}
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p
        className="border-t px-4 py-2 text-[11px] teks-muted"
        style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
      >
        Kolom jumlah memakai tanda + (masuk) dan - (keluar). {TYPE_LABEL.masuk} menambah saldo,{" "}
        {TYPE_LABEL.keluar} mengurangi.
      </p>
    </section>
  );
}
