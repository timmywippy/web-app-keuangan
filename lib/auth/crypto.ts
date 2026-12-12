/**
 * Kriptografi gerbang passcode lokal (tanpa backend).
 *
 * Cara kerjanya singkat:
 * 1. Passcode + salt acak dilewatkan ke PBKDF2-SHA256 (210.000 iterasi) sehingga
 *    menghasilkan 256-bit kunci.
 * 2. Kunci itu dipakai dua hal:
 *    a. mengenkripsi seluruh data transaksi dengan AES-GCM 256,
 *    b. diturunkan lagi jadi "verifier" = SHA-256 dari kunci, disimpan di browser.
 * 3. Saat membuka kunci, passcode yang diketik diturunkan ulang dengan salt yang sama,
 *    lalu hash-nya dibandingkan dengan verifier. Cocok => kunci dipakai untuk mendekripsi data.
 *
 * 4. Jalur alternatif: kode pemulihan memakai PBKDF2 dengan SALT TERPISAH dan membungkus
 *    kunci data di atas (`lib/auth/kodePemulihan.ts`), jadi kode itu bisa membuka data
 *    tanpa passcode. Rinciannya ada di README.
 *
 * Catatan: passcode aslinya tidak pernah disimpan. Namun karena semuanya jalan di browser,
 * penyerang yang menguasai perangkat tetap bisa mencoba menebak passcode secara offline
 * (brute force). Iterasi PBKDF2 yang tinggi membuatnya mahal, tapi bukan mustahil.
 * Ini adalah gerbang privasi, bukan pengganti enkripsi tingkat sistem operasi.
 */

export const ITERASI_PBKDF2 = 210_000;
export const PANJANG_SALT = 16;
export const PANJANG_IV = 12;

export interface HasilKunci {
  key: CryptoKey;
  verifier: string;
}

function webCrypto(): Crypto {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  if (!c || !c.subtle) {
    throw new Error("Web Crypto tidak tersedia di browser ini.");
  }
  return c;
}

export function webCryptoTersedia(): boolean {
  try {
    return Boolean(webCrypto().subtle) && typeof TextEncoder !== "undefined";
  } catch {
    return false;
  }
}

export function punyaRandomUUID(): boolean {
  const c = typeof globalThis !== "undefined" ? globalThis.crypto : undefined;
  return Boolean(c && typeof c.randomUUID === "function");
}

// ------------------------------------------------------------ bantu base64

export function base64Dari(bytes: Uint8Array): string {
  let biner = "";
  const potongan = 0x8000;
  for (let i = 0; i < bytes.length; i += potongan) {
    biner += String.fromCharCode(...bytes.subarray(i, i + potongan));
  }
  return btoa(biner);
}

export function bytesDariBase64(teks: string): Uint8Array<ArrayBuffer> {
  const biner = atob(teks);
  const hasil = new Uint8Array(new ArrayBuffer(biner.length));
  for (let i = 0; i < biner.length; i += 1) {
    hasil[i] = biner.charCodeAt(i);
  }
  return hasil;
}

/** Byte acak dari sumber kripto browser (dipakai juga untuk membuat kode pemulihan). */
export function byteAcak(panjang: number): Uint8Array<ArrayBuffer> {
  return webCrypto().getRandomValues(new Uint8Array(panjang));
}

export function saltAcak(panjang = PANJANG_SALT): string {
  return base64Dari(byteAcak(panjang));
}

// ------------------------------------------------------- turunkan kunci

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export interface HasilKunciMentah extends HasilKunci {
  /**
   * Kunci mentah dalam base64. Dipakai sekejap untuk membungkus kunci data ke kode pemulihan;
   * jangan pernah disimpan apa adanya di localStorage.
   */
  mentah: string;
}

export async function turunkanKunciMentah(
  passcode: string,
  saltB64: string,
  iterasi: number = ITERASI_PBKDF2,
): Promise<HasilKunciMentah> {
  const c = webCrypto();
  const bahan = await c.subtle.importKey("raw", encoder.encode(passcode), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bit = await c.subtle.deriveBits(
    { name: "PBKDF2", salt: bytesDariBase64(saltB64), iterations: iterasi, hash: "SHA-256" },
    bahan,
    256,
  );
  const bitKunci = new Uint8Array(bit);
  const key = await c.subtle.importKey("raw", bitKunci, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
  const cap = await c.subtle.digest("SHA-256", bitKunci);
  return { key, verifier: base64Dari(new Uint8Array(cap)), mentah: base64Dari(bitKunci) };
}

export async function turunkanKunci(
  passcode: string,
  saltB64: string,
  iterasi: number = ITERASI_PBKDF2,
): Promise<HasilKunci> {
  const { key, verifier } = await turunkanKunciMentah(passcode, saltB64, iterasi);
  return { key, verifier };
}

/** Impor kembali byte kunci AES-GCM (mis. kunci data hasil membuka kode pemulihan). */
export async function imporKunciAes(mentahB64: string): Promise<CryptoKey> {
  return webCrypto().subtle.importKey("raw", bytesDariBase64(mentahB64), { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
}

// ------------------------------------------------------------- enkripsi

export interface AmplopTerenkripsi {
  v: 2;
  enc: "AES-GCM";
  iv: string;
  ct: string;
}

export async function enkripsiTeks(
  teks: string,
  key: CryptoKey,
): Promise<{ iv: string; ct: string }> {
  const c = webCrypto();
  const iv = c.getRandomValues(new Uint8Array(PANJANG_IV));
  const ct = await c.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(teks));
  return { iv: base64Dari(iv), ct: base64Dari(new Uint8Array(ct)) };
}

export async function dekripsiTeks(ivB64: string, ctB64: string, key: CryptoKey): Promise<string> {
  const c = webCrypto();
  const jelas = await c.subtle.decrypt(
    { name: "AES-GCM", iv: bytesDariBase64(ivB64) },
    key,
    bytesDariBase64(ctB64),
  );
  return decoder.decode(jelas);
}

/** Bandingkan dua string dengan waktu tetap (mengurangi kebocoran lewat waktu respons). */
export function samaAman(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let beda = 0;
  for (let i = 0; i < a.length; i += 1) {
    beda |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return beda === 0;
}
