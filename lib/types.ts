// Model data inti aplikasi keuangan bisnis & pribadi.
// Semua angka disimpan sebagai number (Rupiah penuh, tanpa desimal).

export type Book = "bisnis" | "pribadi";

export type TxType = "masuk" | "keluar";

export interface Transaction {
  id: string;
  /** Buku catatan: bisnis atau pribadi */
  book: Book;
  /** Jenis arus kas */
  type: TxType;
  /** Tanggal transaksi, format YYYY-MM-DD (tanggal lokal) */
  date: string;
  /** Jumlah dalam Rupiah, selalu > 0 */
  amount: number;
  category: string;
  note: string;
  /** Metadata teknis */
  createdAt: string;
  updatedAt: string;
}

/** Data yang diisi pengguna lewat form (tanpa metadata teknis). */
export interface TransactionInput {
  book: Book;
  type: TxType;
  date: string;
  amount: number;
  category: string;
  note: string;
}

export const BOOKS: Book[] = ["bisnis", "pribadi"];

export const BOOK_LABEL: Record<Book, string> = {
  bisnis: "Bisnis",
  pribadi: "Pribadi",
};

export const TYPE_LABEL: Record<TxType, string> = {
  masuk: "Masuk",
  keluar: "Keluar",
};

export const TYPES: TxType[] = ["masuk", "keluar"];
