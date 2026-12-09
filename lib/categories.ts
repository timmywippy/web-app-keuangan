import type { Book, TxType } from "./types";

/** Kategori bawaan. Pengguna tetap bisa mengetik kategori sendiri di form. */
export const DEFAULT_CATEGORIES: Record<Book, Record<TxType, string[]>> = {
  bisnis: {
    masuk: ["Penjualan", "Jasa", "Modal Usaha", "Pendapatan Lain"],
    keluar: [
      "Bahan Baku",
      "Gaji Karyawan",
      "Operasional",
      "Sewa Tempat",
      "Pemasaran",
      "Pajak & Administrasi",
      "Peralatan",
    ],
  },
  pribadi: {
    masuk: ["Gaji", "Bonus", "Hasil Investasi", "Pendapatan Lain"],
    keluar: [
      "Makan & Minum",
      "Transportasi",
      "Belanja Harian",
      "Tagihan & Utilitas",
      "Kesehatan",
      "Pendidikan",
      "Hiburan",
      "Tabungan & Investasi",
    ],
  },
};

/** Daftar kategori untuk satu buku (masuk + keluar), tanpa duplikat. */
export function categoriesForBook(book: Book): string[] {
  return Array.from(
    new Set([...DEFAULT_CATEGORIES[book].masuk, ...DEFAULT_CATEGORIES[book].keluar]),
  );
}
