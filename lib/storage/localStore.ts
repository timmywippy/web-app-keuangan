import type { Transaction } from "../types";
import { urutTampilan } from "../summary";

/**
 * Lapisan penyimpanan lokal (local-first).
 *
 * MVP ini memakai localStorage supaya sederhana dan pasti jalan tanpa backend.
 * Seluruh fungsi di bawah ini sudah berbentuk async, jadi kalau nanti pindah ke
 * IndexedDB, cukup ganti isi berkas ini tanpa mengubah komponen UI.
 */

export const STORAGE_KEY = "keuangan-bisnis-pribadi:v1";

function adaWindow(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function penyimpananTersedia(): boolean {
  if (!adaWindow()) return false;
  try {
    const uji = "__uji_penyimpanan__";
    window.localStorage.setItem(uji, "1");
    window.localStorage.removeItem(uji);
    return true;
  } catch {
    return false;
  }
}

export function createId(): string {
  const kripto = typeof crypto !== "undefined" ? crypto : undefined;
  if (kripto && typeof kripto.randomUUID === "function") {
    return kripto.randomUUID();
  }
  return `tx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function angkaValid(nilai: unknown): nilai is number {
  return typeof nilai === "number" && Number.isFinite(nilai);
}

/** Validasi ketat: data rusak/kuno diabaikan, bukan bikin aplikasi error. */
function transaksiValid(nilai: unknown): nilai is Transaction {
  if (!nilai || typeof nilai !== "object") return false;
  const kandidat = nilai as Record<string, unknown>;
  return (
    typeof kandidat.id === "string" &&
    (kandidat.book === "bisnis" || kandidat.book === "pribadi") &&
    (kandidat.type === "masuk" || kandidat.type === "keluar") &&
    typeof kandidat.date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(kandidat.date) &&
    angkaValid(kandidat.amount) &&
    kandidat.amount > 0 &&
    typeof kandidat.category === "string" &&
    typeof kandidat.note === "string"
  );
}

function normalkan(nilai: unknown): Transaction | null {
  if (!transaksiValid(nilai)) return null;
  const asal = nilai as Transaction;
  const sekarang = new Date().toISOString();
  return {
    id: asal.id,
    book: asal.book,
    type: asal.type,
    date: asal.date,
    amount: Math.round(asal.amount),
    category: asal.category.trim() || "Tanpa kategori",
    note: (asal.note ?? "").trim(),
    createdAt: typeof asal.createdAt === "string" ? asal.createdAt : sekarang,
    updatedAt: typeof asal.updatedAt === "string" ? asal.updatedAt : sekarang,
  };
}

/** Baca langsung dari localStorage (sinkron, hanya untuk dipakai di browser). */
export function bacaLangsung(): Transaction[] {
  if (!adaWindow()) return [];
  try {
    const mentah = window.localStorage.getItem(STORAGE_KEY);
    if (!mentah) return [];
    const diurai: unknown = JSON.parse(mentah);
    if (!Array.isArray(diurai)) return [];
    const bersih = diurai
      .map((item) => normalkan(item))
      .filter((item): item is Transaction => item !== null);
    return urutTampilan(bersih);
  } catch {
    return [];
  }
}

function tulisLangsung(transactions: Transaction[]): void {
  if (!adaWindow()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// ---------------------------------------------------------------- API publik

export async function listTransactions(): Promise<Transaction[]> {
  return bacaLangsung();
}

/** Tambah baru (tanpa id) atau perbarui (dengan id). Mengembalikan daftar terbaru. */
export async function simpanTransaksi(
  data: Omit<Transaction, "id" | "createdAt" | "updatedAt"> &
    Partial<Pick<Transaction, "id">>,
): Promise<Transaction[]> {
  const daftar = bacaLangsung();
  const sekarang = new Date().toISOString();
  const id = data.id ?? createId();
  const indeks = daftar.findIndex((tx) => tx.id === id);

  if (indeks >= 0) {
    const lama = daftar[indeks];
    daftar[indeks] = {
      ...lama,
      book: data.book,
      type: data.type,
      date: data.date,
      amount: Math.round(data.amount),
      category: data.category.trim() || "Tanpa kategori",
      note: data.note.trim(),
      updatedAt: sekarang,
    };
  } else {
    daftar.push({
      id,
      book: data.book,
      type: data.type,
      date: data.date,
      amount: Math.round(data.amount),
      category: data.category.trim() || "Tanpa kategori",
      note: data.note.trim(),
      createdAt: sekarang,
      updatedAt: sekarang,
    });
  }

  const terurut = urutTampilan(daftar);
  tulisLangsung(terurut);
  return terurut;
}

export async function hapusTransaksi(id: string): Promise<Transaction[]> {
  const daftar = bacaLangsung().filter((tx) => tx.id !== id);
  tulisLangsung(daftar);
  return daftar;
}

/** Ganti seluruh isi penyimpanan (dipakai untuk impor contoh data / reset). */
export async function gantiSemua(transactions: Transaction[]): Promise<Transaction[]> {
  const bersih = transactions
    .map((item) => normalkan(item))
    .filter((item): item is Transaction => item !== null);
  const terurut = urutTampilan(bersih);
  tulisLangsung(terurut);
  return terurut;
}

export async function kosongkanSemua(): Promise<Transaction[]> {
  if (adaWindow()) window.localStorage.removeItem(STORAGE_KEY);
  return [];
}

/** Bikin objek transaksi lengkap dari input form (dipakai untuk data contoh). */
export function buatTransaksi(
  data: Omit<Transaction, "id" | "createdAt" | "updatedAt">,
): Transaction {
  const sekarang = new Date().toISOString();
  return { ...data, id: createId(), createdAt: sekarang, updatedAt: sekarang };
}
