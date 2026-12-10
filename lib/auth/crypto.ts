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

export function saltAcak(panjang = PANJANG_SALT): string {
  const bytes = webCrypto().getRandomValues(new Uint8Array(panjang));
  return base64Dari(bytes);
}

// ------------------------------------------------------- turunkan kunci

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export async function turunkanKunci(
  passcode: string,
  saltB64: string,
  iterasi: number = ITERASI_PBKDF2,
): Promise<HasilKunci> {
  const c = webCrypto();
  const bahan = await c.subtle.importKey("raw", encoder.encode(passcode), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bit = await c.subtle.deriveBits(
    { name: "PBKDF2", salt: bytesDariBase64(saltB64), iterations: iterasi, hash: "SHA-256" },
    bahan,
    256,
  );
  const mentah = new Uint8Array(bit);
  const key = await c.subtle.importKey("raw", mentah, { name: "AES-GCM" }, false, [
    "encrypt",
    "decrypt",
  ]);
  const cap = await c.subtle.digest("SHA-256", mentah);
  return { key, verifier: base64Dari(new Uint8Array(cap)) };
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
