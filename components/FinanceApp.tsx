"use client";

import { useMemo, useState } from "react";
import type { Book, Transaction, TxType } from "@/lib/types";
import { BOOKS, BOOK_LABEL, TYPE_LABEL } from "@/lib/types";
import { daftarBulan, FILTER_AWAL, ringkas, terapkanFilter, urutTampilan } from "@/lib/summary";
import { formatBulan } from "@/lib/format";
import { useTransactions } from "@/lib/store/useTransactions";
import BalanceCards from "./BalanceCards";
import TransactionForm from "./TransactionForm";
import TransactionList from "./TransactionList";
import ExportPanel from "./ExportPanel";

type FilterBuku = Book | "semua";
type FilterTipe = TxType | "semua";

export default function FinanceApp() {
  const { transactions, siap, error, simpan, hapus, isiContoh, kosongkan } = useTransactions();

  const [editing, setEditing] = useState<Transaction | null>(null);
  const [filterBuku, setFilterBuku] = useState<FilterBuku>(FILTER_AWAL.book);
  const [filterTipe, setFilterTipe] = useState<FilterTipe>(FILTER_AWAL.type);
  const [filterBulan, setFilterBulan] = useState<string>(FILTER_AWAL.bulan);
  const [cari, setCari] = useState<string>("");

  const ringkasan = useMemo(() => ringkas(transactions), [transactions]);
  const bulanTersedia = useMemo(() => daftarBulan(transactions), [transactions]);
  const tampil = useMemo(
    () =>
      urutTampilan(
        terapkanFilter(transactions, {
          book: filterBuku,
          type: filterTipe,
          bulan: filterBulan,
          cari,
        }),
      ),
    [transactions, filterBuku, filterTipe, filterBulan, cari],
  );

  async function tanganiHapus(tx: Transaction) {
    const setuju = window.confirm(
      `Hapus transaksi "${tx.category}" sebesar Rp ${tx.amount.toLocaleString("id-ID")}?`,
    );
    if (!setuju) return;
    await hapus(tx.id);
    if (editing?.id === tx.id) setEditing(null);
  }

  const gayaChip = (aktif: boolean) =>
    `rounded-lg px-3 py-1.5 text-xs font-medium transition ${
      aktif
        ? "bg-slate-900 text-white"
        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
    }`;

  const gayaPilih =
    "rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 outline-none focus:border-emerald-500";

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Keuangan Bisnis &amp; Pribadi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Catat pemasukan dan pengeluaran dua buku sekaligus. Data disimpan lokal di browser ini,
          tidak dikirim ke mana pun.
        </p>
      </header>

      {error ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          {error}
        </p>
      ) : null}

      <BalanceCards ringkasan={ringkasan} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <div className="space-y-6">
          <TransactionForm editing={editing} onSimpan={simpan} onBatal={() => setEditing(null)} />
          <ExportPanel
            semua={transactions}
            tampil={tampil}
            onIsiContoh={isiContoh}
            onKosongkan={kosongkan}
          />
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterBuku("semua")}
                className={gayaChip(filterBuku === "semua")}
              >
                Semua Buku
              </button>
              {BOOKS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilterBuku(item)}
                  className={gayaChip(filterBuku === item)}
                >
                  {BOOK_LABEL[item]}
                </button>
              ))}

              <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" />

              <select
                value={filterTipe}
                onChange={(event) => setFilterTipe(event.target.value as FilterTipe)}
                className={gayaPilih}
              >
                <option value="semua">Semua tipe</option>
                <option value="masuk">{TYPE_LABEL.masuk}</option>
                <option value="keluar">{TYPE_LABEL.keluar}</option>
              </select>

              <select
                value={filterBulan}
                onChange={(event) => setFilterBulan(event.target.value)}
                className={gayaPilih}
              >
                <option value="semua">Semua bulan</option>
                {bulanTersedia.map((bulan) => (
                  <option key={bulan} value={bulan}>
                    {formatBulan(bulan)}
                  </option>
                ))}
              </select>

              <input
                type="search"
                value={cari}
                onChange={(event) => setCari(event.target.value)}
                placeholder="Cari kategori atau catatan..."
                className="min-w-[10rem] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500"
              />
            </div>
          </section>

          {siap ? (
            <TransactionList
              transactions={tampil}
              totalData={transactions.length}
              onUbah={(tx) => {
                setEditing(tx);
                if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              onHapus={tanganiHapus}
            />
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Memuat data lokal...
            </div>
          )}
        </div>
      </div>

      <footer className="mt-8 text-center text-xs text-slate-400">
        Local-first MVP, data tersimpan di penyimpanan browser. Ekspor rutin untuk cadangan.
      </footer>
    </div>
  );
}
