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

export default function TransactionList({ transactions, totalData, onUbah, onHapus }: Props) {
  if (totalData === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm font-medium text-slate-700">Belum ada transaksi</p>
        <p className="mt-1 text-sm text-slate-500">
          Tambah lewat form di samping, atau pakai tombol &ldquo;Isi contoh data&rdquo; untuk
          mencoba dulu.
        </p>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
        <p className="text-sm font-medium text-slate-700">Tidak ada yang cocok dengan filter</p>
        <p className="mt-1 text-sm text-slate-500">Coba ubah buku, tipe, bulan, atau kata kunci.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-4 py-3 font-semibold">Tanggal</th>
              <th className="px-4 py-3 font-semibold">Buku</th>
              <th className="px-4 py-3 font-semibold">Kategori</th>
              <th className="px-4 py-3 font-semibold">Catatan</th>
              <th className="px-4 py-3 text-right font-semibold">Jumlah</th>
              <th className="px-4 py-3 text-right font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {transactions.map((tx) => (
              <tr key={tx.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                  {formatTanggal(tx.date)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      tx.book === "bisnis"
                        ? "bg-sky-100 text-sky-700"
                        : "bg-violet-100 text-violet-700"
                    }`}
                  >
                    {BOOK_LABEL[tx.book]}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-slate-800">{tx.category}</span>
                  <span
                    className={`ml-2 text-xs font-medium ${
                      tx.type === "masuk" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {TYPE_LABEL[tx.type]}
                  </span>
                </td>
                <td className="max-w-[16rem] truncate px-4 py-3 text-slate-500">
                  {tx.note || "-"}
                </td>
                <td
                  className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${
                    tx.type === "masuk" ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {tx.type === "masuk" ? "+" : "-"}
                  {formatRupiah(tx.amount)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onUbah(tx)}
                    className="rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                  >
                    Ubah
                  </button>
                  <button
                    type="button"
                    onClick={() => onHapus(tx)}
                    className="ml-2 rounded-md border border-rose-200 px-2 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    Hapus
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-slate-100 bg-slate-50 px-4 py-2 text-xs text-slate-500">
        Menampilkan {transactions.length} dari {totalData} transaksi.
      </p>
    </div>
  );
}
