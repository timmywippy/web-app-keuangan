import type { Transaction } from "../types";
import { urutTampilan } from "../summary";
import { dekripsiTeks, enkripsiTeks } from "../auth/crypto";

/**
 * Lapisan penyimpanan lokal (local-first).
 *
 * Isi penyimpanan bisa berbentuk dua rupa:
 * 1. **Daftar biasa** (JSON array) — data versi lama, atau saat passcode dimatikan.
 * 2. **Amplop terenkripsi** — `{ v: 2, enc: "AES-GCM", iv, ct }`, dipakai saat passcode aktif.
 *
 * Seluruh fungsi async dan menerima `kunci` (CryptoKey atau null). Jadi kalau nanti
 * pindah ke IndexedDB, cukup ganti isi berkas ini tanpa mengubah komponen UI.
 */

export const STORAGE_KEY = "keuangan-bisnis-pribadi:v1";

export const GALAT_TERKUNCI = "TERKUNCI";
export const GALAT_DEKRIPSI = "TIDAK_BISA_DIBUKA";

export type KunciData = CryptoKey | null;

export interface AmplopTerenkripsi {
  v: 2;
  enc: "AES-GCM";
  iv: string;
  ct: string;
}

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

/** Bersihkan daftar apa pun menjadi daftar transaksi yang sah (dipakai juga untuk impor cadangan). */
export function normalkanDaftar(nilai: unknown): Transaction[] {
  if (!Array.isArray(nilai)) return [];
  const bersih = nilai
    .map((item) => normalkan(item))
    .filter((item): item is Transaction => item !== null);
  return urutTampilan(bersih);
}

// --------------------------------------------------------- mentah & status

/** Isi penyimpanan apa adanya (string), atau null. */
export function bacaMentah(): string | null {
  if (!adaWindow()) return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function cekAmplop(mentah: string | null): AmplopTerenkripsi | null {
  if (!mentah) return null;
  try {
    const diurai: unknown = JSON.parse(mentah);
    if (!diurai || typeof diurai !== "object" || Array.isArray(diurai)) return null;
    const kandidat = diurai as Record<string, unknown>;
    if (
      kandidat.enc === "AES-GCM" &&
      typeof kandidat.iv === "string" &&
      typeof kandidat.ct === "string"
    ) {
      return { v: 2, enc: "AES-GCM", iv: kandidat.iv, ct: kandidat.ct };
    }
    return null;
  } catch {
    return null;
  }
}

export type StatusPenyimpanan = "kosong" | "terenkripsi" | "terbuka";

export function statusPenyimpanan(): StatusPenyimpanan {
  const mentah = bacaMentah();
  if (!mentah) return "kosong";
  return cekAmplop(mentah) ? "terenkripsi" : "terbuka";
}

// ------------------------------------------------------------- baca & tulis

async function bacaDaftar(kunci: KunciData): Promise<Transaction[]> {
  const mentah = bacaMentah();
  if (!mentah) return [];

  const amplop = cekAmplop(mentah);
  if (amplop) {
    if (!kunci) throw new Error(GALAT_TERKUNCI);
    let teks: string;
    try {
      teks = await dekripsiTeks(amplop.iv, amplop.ct, kunci);
    } catch {
      throw new Error(GALAT_DEKRIPSI);
    }
    try {
      return normalkanDaftar(JSON.parse(teks));
    } catch {
      throw new Error(GALAT_DEKRIPSI);
    }
  }

  try {
    return normalkanDaftar(JSON.parse(mentah));
  } catch {
    return [];
  }
}

async function tulisDaftar(daftar: Transaction[], kunci: KunciData): Promise<void> {
  if (!adaWindow()) return;
  if (kunci) {
    const { iv, ct } = await enkripsiTeks(JSON.stringify(daftar), kunci);
    const amplop: AmplopTerenkripsi = { v: 2, enc: "AES-GCM", iv, ct };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(amplop));
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(daftar));
}

// ---------------------------------------------------------------- API publik

export async function listTransactions(kunci: KunciData): Promise<Transaction[]> {
  return bacaDaftar(kunci);
}

/** Tambah baru (tanpa id) atau perbarui (dengan id). Mengembalikan daftar terbaru. */
export async function simpanTransaksi(
  data: Omit<Transaction, "id" | "createdAt" | "updatedAt"> &
    Partial<Pick<Transaction, "id">>,
  kunci: KunciData,
): Promise<Transaction[]> {
  const daftar = await bacaDaftar(kunci);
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
  await tulisDaftar(terurut, kunci);
  return terurut;
}

export async function hapusTransaksi(id: string, kunci: KunciData): Promise<Transaction[]> {
  const daftar = (await bacaDaftar(kunci)).filter((tx) => tx.id !== id);
  await tulisDaftar(daftar, kunci);
  return daftar;
}

/** Ganti seluruh isi penyimpanan (dipakai untuk contoh data, impor cadangan, reset, migrasi). */
export async function gantiSemua(
  transactions: Transaction[],
  kunci: KunciData,
): Promise<Transaction[]> {
  const terurut = normalkanDaftar(transactions);
  await tulisDaftar(terurut, kunci);
  return terurut;
}

/** Hapus data. Kalau passcode aktif, `kunci` wajib supaya bentuk penyimpanan tetap terjaga. */
export async function kosongkanSemua(kunci: KunciData = null): Promise<Transaction[]> {
  await tulisDaftar([], kunci);
  if (adaWindow() && !kunci) window.localStorage.removeItem(STORAGE_KEY);
  return [];
}

/** Bikin objek transaksi lengkap dari input form (dipakai untuk data contoh). */
export function buatTransaksi(
  data: Omit<Transaction, "id" | "createdAt" | "updatedAt">,
): Transaction {
  const sekarang = new Date().toISOString();
  return { ...data, id: createId(), createdAt: sekarang, updatedAt: sekarang };
}
