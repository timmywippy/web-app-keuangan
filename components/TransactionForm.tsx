"use client";

import { useEffect, useState } from "react";
import type { Book, Transaction, TransactionInput, TxType } from "@/lib/types";
import { BOOK_LABEL, BOOKS, TYPE_LABEL, TYPES } from "@/lib/types";
import { categoriesForBook } from "@/lib/categories";
import { formatRupiah, parseJumlah, todayISO } from "@/lib/format";

interface Props {
  editing: Transaction | null;
  onSimpan: (input: TransactionInput, id?: string) => Promise<void>;
  onBatal: () => void;
}

interface Kesalahan {
  jumlah?: string;
  kategori?: string;
}

export default function TransactionForm({ editing, onSimpan, onBatal }: Props) {
  const [book, setBook] = useState<Book>("bisnis");
  const [type, setType] = useState<TxType>("keluar");
  const [date, setDate] = useState<string>(todayISO());
  const [jumlahTeks, setJumlahTeks] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [kesalahan, setKesalahan] = useState<Kesalahan>({});
  const [menyimpan, setMenyimpan] = useState(false);

  // Saat tombol "Ubah" diklik di daftar, form ikut terisi.
  useEffect(() => {
    if (editing) {
      setBook(editing.book);
      setType(editing.type);
      setDate(editing.date);
      setJumlahTeks(String(editing.amount));
      setCategory(editing.category);
      setNote(editing.note);
      setKesalahan({});
    }
  }, [editing]);

  const jumlah = parseJumlah(jumlahTeks);

  function resetForm() {
    setJumlahTeks("");
    setCategory("");
    setNote("");
    setKesalahan({});
    setDate(todayISO());
  }

  async function kirim(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const temuan: Kesalahan = {};
    if (!date) temuan.jumlah = "Tanggal wajib diisi.";
    if (!(jumlah > 0)) temuan.jumlah = "Jumlah harus lebih besar dari 0.";
    if (!category.trim()) temuan.kategori = "Kategori wajib diisi.";
    setKesalahan(temuan);
    if (Object.keys(temuan).length > 0) return;

    setMenyimpan(true);
    try {
      await onSimpan(
        { book, type, date, amount: jumlah, category: category.trim(), note: note.trim() },
        editing?.id,
      );
      resetForm();
      if (editing) onBatal();
    } finally {
      setMenyimpan(false);
    }
  }

  const gayaInput =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
  const gayaLabel = "mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-slate-900">
          {editing ? "Ubah Transaksi" : "Tambah Transaksi"}
        </h2>
        {editing ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
            mode ubah
          </span>
        ) : null}
      </div>

      <form onSubmit={kirim} className="mt-4 space-y-3">
        <div>
          <span className={gayaLabel}>Buku</span>
          <div className="grid grid-cols-2 gap-2">
            {BOOKS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setBook(item)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  book === item
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {BOOK_LABEL[item]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className={gayaLabel}>Tipe</span>
          <div className="grid grid-cols-2 gap-2">
            {TYPES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setType(item)}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  type === item
                    ? item === "masuk"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                      : "border-rose-500 bg-rose-50 text-rose-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {TYPE_LABEL[item]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className={gayaLabel} htmlFor="tanggal">
            Tanggal
          </label>
          <input
            id="tanggal"
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={gayaInput}
          />
        </div>

        <div>
          <label className={gayaLabel} htmlFor="jumlah">
            Jumlah (Rp)
          </label>
          <input
            id="jumlah"
            type="text"
            inputMode="numeric"
            placeholder="cth. 250000"
            value={jumlahTeks}
            onChange={(event) => setJumlahTeks(event.target.value)}
            className={gayaInput}
          />
          <p className="mt-1 text-xs text-slate-400">
            {jumlah > 0 ? `Terbaca: ${formatRupiah(jumlah)}` : "Hanya angka, tanpa titik atau koma."}
          </p>
          {kesalahan.jumlah ? (
            <p className="mt-1 text-xs font-medium text-rose-600">{kesalahan.jumlah}</p>
          ) : null}
        </div>

        <div>
          <label className={gayaLabel} htmlFor="kategori">
            Kategori
          </label>
          <input
            id="kategori"
            type="text"
            list="daftar-kategori"
            placeholder="Pilih atau ketik sendiri"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={gayaInput}
          />
          <datalist id="daftar-kategori">
            {categoriesForBook(book).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {kesalahan.kategori ? (
            <p className="mt-1 text-xs font-medium text-rose-600">{kesalahan.kategori}</p>
          ) : null}
        </div>

        <div>
          <label className={gayaLabel} htmlFor="catatan">
            Catatan (opsional)
          </label>
          <textarea
            id="catatan"
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="cth. Pesanan katering kantor"
            className={`${gayaInput} resize-none`}
          />
        </div>

        <div className="flex gap-2 pt-1">
          <button
            type="submit"
            disabled={menyimpan}
            className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {menyimpan ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah"}
          </button>
          {editing ? (
            <button
              type="button"
              onClick={() => {
                onBatal();
                resetForm();
              }}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
