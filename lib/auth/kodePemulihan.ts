/**
 * Kode pemulihan sekali-tampil (recovery code) — jalur masuk alternatif kalau passcode lupa.
 *
 * Skema singkat:
 * 1. Kode dibuat acak: 12 karakter dari alfabet 30 huruf-angka tanpa karakter ambigu
 *    (tanpa I, L, O, U dan tanpa 0, 1), ditampilkan sebagai tiga grup `XXXX-XXXX-XXXX`
 *    (≈59 bit entropi). Kode hanya ditampilkan sekali, saat dibuat.
 * 2. Kode diturunkan dengan PBKDF2-SHA256 (210.000 iterasi) memakai **salt terpisah**
 *    dari salt passcode -> kunci kode (Kc) + verifier = SHA-256(Kc) (pola sama seperti passcode).
 * 3. Kunci data (yaitu kunci hasil turunan passcode) **dibungkus** dengan Kc memakai AES-GCM 256,
 *    lalu simpan `{iv, ct}` di pengaturan auth. Karena itu kode pemulihan bisa membuka data
 *    tanpa passcode, sekaligus bisa dipakai untuk membuat passcode baru.
 *
 * Semua ini tetap lokal: tidak ada verifier, kode, atau kunci yang dikirim ke server.
 * Kehilangan kode = sama seperti kehilangan passcode, dan cadangan `.json` tetap penyelamat terakhir.
 */

import {
  ITERASI_PBKDF2,
  byteAcak,
  dekripsiTeks,
  enkripsiTeks,
  imporKunciAes,
  samaAman,
  saltAcak,
  turunkanKunciMentah,
} from "./crypto";
import type { PengaturanPemulihan } from "./authStore";

export const ALFABET_KODE = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
export const PANJANG_KODE = 12;
export const UKURAN_KELOMPOK = 4;

/** Ambil indeks acak tanpa bias (buang byte di luar kelipatan panjang alfabet). */
function indeksAcak(): number {
  const jumlah = ALFABET_KODE.length;
  const batas = Math.floor(256 / jumlah) * jumlah;
  let byte = byteAcak(1)[0];
  let putaran = 0;
  while (byte >= batas && putaran < 64) {
    byte = byteAcak(1)[0];
    putaran += 1;
  }
  return byte % jumlah;
}

export function buatKodePemulihan(): string {
  let kode = "";
  for (let i = 0; i < PANJANG_KODE; i += 1) {
    kode += ALFABET_KODE[indeksAcak()];
  }
  return kode;
}

/** "abcd efgh-ijkl" -> "ABCDEFGHIJKL" (huruf besar, tanpa spasi/tanda hubung/karakter asing). */
export function rapikanKode(teks: string): string {
  return teks.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

/** "ABCDEFGHIJKL" -> "ABCD-EFGH-IJKL" (grup empat huruf supaya mudah dibaca ulang). */
export function kodeTerbaca(kode: string): string {
  const bersih = rapikanKode(kode);
  const bagian: string[] = [];
  for (let i = 0; i < bersih.length; i += UKURAN_KELOMPOK) {
    bagian.push(bersih.slice(i, i + UKURAN_KELOMPOK));
  }
  return bagian.join("-");
}

export function kodeLengkap(kode: string): boolean {
  return rapikanKode(kode).length === PANJANG_KODE;
}

interface TurunanKode {
  kunci: CryptoKey;
  verifier: string;
  mentah: string;
}

async function turunkanKode(kode: string, salt: string, iterasi: number): Promise<TurunanKode> {
  const { key, verifier, mentah } = await turunkanKunciMentah(rapikanKode(kode), salt, iterasi);
  return { kunci: key, verifier, mentah };
}

export interface PemulihanBaru {
  /** Potongan yang disimpan di pengaturan auth (tanpa kode aslinya). */
  pengaturan: PengaturanPemulihan;
  /** Kode yang ditampilkan sekali ke pengguna. */
  kode: string;
  /** Kunci kode di memori, supaya kunci data bisa dibungkus ulang tanpa mengetik kode lagi. */
  kunciPemulihan: CryptoKey;
}

/** Buat kode pemulihan baru + bungkus kunci data supaya kode itu bisa membuka data. */
export async function buatPemulihan(
  kunciDataMentah: string,
  dibuat: string = new Date().toISOString(),
): Promise<PemulihanBaru> {
  const kode = buatKodePemulihan();
  const salt = saltAcak();
  const turunan = await turunkanKode(kode, salt, ITERASI_PBKDF2);
  const terbalut = await enkripsiTeks(kunciDataMentah, turunan.kunci);
  return {
    kode,
    kunciPemulihan: turunan.kunci,
    pengaturan: {
      salt,
      iterasi: ITERASI_PBKDF2,
      verifier: turunan.verifier,
      iv: terbalut.iv,
      ct: terbalut.ct,
      dibuat,
    },
  };
}

/** Bungkus ulang kunci data dengan kode pemulihan yang sudah ada (kodenya tidak berubah). */
export async function balutKembali(
  pemulihan: PengaturanPemulihan,
  kunciDataMentah: string,
  kunciPemulihan: CryptoKey,
): Promise<PengaturanPemulihan> {
  const terbalut = await enkripsiTeks(kunciDataMentah, kunciPemulihan);
  return { ...pemulihan, iv: terbalut.iv, ct: terbalut.ct };
}

export interface HasilBukaKode {
  ok: boolean;
  /** Kunci kode pemulihan (untuk membungkus ulang kunci data setelah passcode diganti). */
  kunciPemulihan: CryptoKey | null;
  /** Kunci data hasil membuka bungkusan — dipakai untuk mendekripsi catatan. */
  kunciData: CryptoKey | null;
}

/** Coba buka dengan kode pemulihan: cek verifier, lalu buka bungkusan kunci data. */
export async function bukaDenganKode(
  kode: string,
  pemulihan: PengaturanPemulihan,
): Promise<HasilBukaKode> {
  const gagal: HasilBukaKode = { ok: false, kunciPemulihan: null, kunciData: null };
  if (!kodeLengkap(kode)) return gagal;
  let turunan: TurunanKode;
  try {
    turunan = await turunkanKode(kode, pemulihan.salt, pemulihan.iterasi);
  } catch {
    return gagal;
  }
  if (!samaAman(turunan.verifier, pemulihan.verifier)) return gagal;
  try {
    const mentah = await dekripsiTeks(pemulihan.iv, pemulihan.ct, turunan.kunci);
    return {
      ok: true,
      kunciPemulihan: turunan.kunci,
      kunciData: await imporKunciAes(mentah),
    };
  } catch {
    return gagal;
  }
}
