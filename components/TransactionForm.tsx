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
  tanggal?: string;
}

/** Kontrol bersegmen gaya "pill": sekali lirik sudah kelihatan mana yang aktif. */
function Segmen<T extends string>({
  nilai,
  opsi,
  onPilih,
  warnaAktif,
}: {
  nilai: T;
  opsi: { nilai: T; label: string }[];
  onPilih: (nilai: T) => void;
  warnaAktif: (nilai: T) => string;
}) {
  return (
    <div
      className="flex gap-1 rounded-xl border p-1"
      style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
    >
      {opsi.map((item) => {
        const aktif = item.nilai === nilai;
        return (
          <button
            key={item.nilai}
            type="button"
            onClick={() => onPilih(item.nilai)}
            className="flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
            style={
              aktif
                ? { background: warnaAktif(item.nilai), color: "#fff" }
                : { color: "var(--text-lembut)" }
            }
            aria-pressed={aktif}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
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
    if (!date) temuan.tanggal = "Tanggal wajib diisi.";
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

  return (
    <section className="kartu p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">
          {editing ? "Ubah transaksi" : "Tambah transaksi"}
        </h2>
        {editing ? (
          <span className="pil" style={{ background: "var(--waspada-lembut)", color: "var(--waspada)" }}>
            mode ubah
          </span>
        ) : null}
      </div>

      <form onSubmit={kirim} className="mt-4 space-y-3.5">
        <div>
          <span className="label-kecil">Buku</span>
          <div className="mt-1.5">
            <Segmen
              nilai={book}
              onPilih={setBook}
              warnaAktif={() => "var(--text)"}
              opsi={BOOKS.map((item) => ({ nilai: item, label: BOOK_LABEL[item] }))}
            />
          </div>
        </div>

        <div>
          <span className="label-kecil">Tipe</span>
          <div className="mt-1.5">
            <Segmen
              nilai={type}
              onPilih={setType}
              warnaAktif={(nilai) => (nilai === "masuk" ? "var(--masuk)" : "var(--keluar)")}
              opsi={TYPES.map((item) => ({ nilai: item, label: TYPE_LABEL[item] }))}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="label-kecil">Tanggal</span>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="kolom-input angka mt-1.5"
            />
            {kesalahan.tanggal ? (
              <span className="mt-1 block text-[11px]" style={{ color: "var(--keluar)" }}>
                {kesalahan.tanggal}
              </span>
            ) : null}
          </label>

          <label className="block">
            <span className="label-kecil">Jumlah (Rp)</span>
            <span className="mt-1.5 flex items-center gap-2">
              <span
                className="angka rounded-lg border px-2.5 py-2 text-sm font-semibold"
                style={{ borderColor: "var(--border)", background: "var(--surface-2)", color: "var(--muted)" }}
              >
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                placeholder="250000"
                value={jumlahTeks}
                onChange={(event) => setJumlahTeks(event.target.value)}
                className="kolom-input angka"
              />
            </span>
            {kesalahan.jumlah ? (
              <span className="mt-1 block text-[11px]" style={{ color: "var(--keluar)" }}>
                {kesalahan.jumlah}
              </span>
            ) : null}
          </label>
        </div>

        <p className="text-[11px] teks-muted">
          {jumlah > 0 ? `Terbaca: ${formatRupiah(jumlah)}` : "Hanya angka, tanpa titik atau koma."}
        </p>

        <label className="block">
          <span className="label-kecil">Kategori</span>
          <input
            type="text"
            list="daftar-kategori"
            placeholder="Pilih atau ketik sendiri"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="kolom-input mt-1.5"
          />
          <datalist id="daftar-kategori">
            {categoriesForBook(book).map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
          {kesalahan.kategori ? (
            <span className="mt-1 block text-[11px]" style={{ color: "var(--keluar)" }}>
              {kesalahan.kategori}
            </span>
          ) : null}
        </label>

        <label className="block">
          <span className="label-kecil">Catatan (opsional)</span>
          <textarea
            rows={2}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="cth. Pesanan katering kantor"
            className="kolom-input mt-1.5 resize-none"
          />
        </label>

        <div className="flex gap-2 pt-1">
          <button type="submit" disabled={menyimpan} className="tombol-utama flex-1">
            {menyimpan ? "Menyimpan…" : editing ? "Simpan perubahan" : "Tambah"}
          </button>
          {editing ? (
            <button
              type="button"
              onClick={() => {
                onBatal();
                resetForm();
              }}
              className="tombol-garis"
            >
              Batal
            </button>
          ) : null}
        </div>
      </form>
    </section>
  );
}
