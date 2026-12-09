import type { Book, Transaction, TxType } from "./types";
import { BOOKS } from "./types";

export interface Saldo {
  masuk: number;
  keluar: number;
  saldo: number;
  jumlah: number;
}

export interface Ringkasan {
  perBuku: Record<Book, Saldo>;
  total: Saldo;
}

export function saldoKosong(): Saldo {
  return { masuk: 0, keluar: 0, saldo: 0, jumlah: 0 };
}

/** Hitung ringkasan masuk/keluar/saldo per buku dan total gabungan. */
export function ringkas(transactions: Transaction[]): Ringkasan {
  const perBuku: Record<Book, Saldo> = {
    bisnis: saldoKosong(),
    pribadi: saldoKosong(),
  };

  for (const tx of transactions) {
    const target = perBuku[tx.book];
    if (!target) continue;
    target.jumlah += 1;
    if (tx.type === "masuk") target.masuk += tx.amount;
    else target.keluar += tx.amount;
  }

  const total = saldoKosong();
  for (const book of BOOKS) {
    const item = perBuku[book];
    item.saldo = item.masuk - item.keluar;
    total.masuk += item.masuk;
    total.keluar += item.keluar;
    total.jumlah += item.jumlah;
  }
  total.saldo = total.masuk - total.keluar;

  return { perBuku, total };
}

export interface BarisKategori {
  book: Book;
  type: TxType;
  category: string;
  total: number;
  jumlah: number;
}

/** Rekap per buku + jenis + kategori, diurutkan dari nominal terbesar. */
export function ringkasPerKategori(transactions: Transaction[]): BarisKategori[] {
  const peta = new Map<string, BarisKategori>();

  for (const tx of transactions) {
    const kunci = `${tx.book}|${tx.type}|${tx.category}`;
    const baris = peta.get(kunci) ?? {
      book: tx.book,
      type: tx.type,
      category: tx.category,
      total: 0,
      jumlah: 0,
    };
    baris.total += tx.amount;
    baris.jumlah += 1;
    peta.set(kunci, baris);
  }

  return Array.from(peta.values()).sort((a, b) => b.total - a.total);
}

/** "2026-12-09" -> "2026-12" */
export function bulanDari(date: string): string {
  return date.slice(0, 7);
}

/** Daftar bulan yang punya transaksi, terbaru dulu. */
export function daftarBulan(transactions: Transaction[]): string[] {
  return Array.from(new Set(transactions.map((tx) => bulanDari(tx.date)))).sort((a, b) =>
    a < b ? 1 : a > b ? -1 : 0,
  );
}

export interface FilterTransaksi {
  book: Book | "semua";
  type: TxType | "semua";
  bulan: string | "semua";
  cari: string;
}

export const FILTER_AWAL: FilterTransaksi = {
  book: "semua",
  type: "semua",
  bulan: "semua",
  cari: "",
};

export function terapkanFilter(
  transactions: Transaction[],
  filter: FilterTransaksi,
): Transaction[] {
  const kata = filter.cari.trim().toLowerCase();
  return transactions.filter((tx) => {
    if (filter.book !== "semua" && tx.book !== filter.book) return false;
    if (filter.type !== "semua" && tx.type !== filter.type) return false;
    if (filter.bulan !== "semua" && bulanDari(tx.date) !== filter.bulan) return false;
    if (kata) {
      const bahan = `${tx.category} ${tx.note} ${tx.date}`.toLowerCase();
      if (!bahan.includes(kata)) return false;
    }
    return true;
  });
}

/** Urutkan untuk tampilan: tanggal terbaru dulu, lalu yang paling akhir diubah. */
export function urutTampilan(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
  });
}

/** Urutkan untuk ekspor: tanggal terlama dulu (kronologis). */
export function urutEkspor(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
  });
}
