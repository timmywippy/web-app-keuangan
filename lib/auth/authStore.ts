/**
 * Simpanan pengaturan gerbang passcode.
 *
 * - `keuangan-bisnis-pribadi:auth:v1`  -> pengaturan passcode (salt, verifier, dll.)
 * - `keuangan-bisnis-pribadi:v1`       -> data transaksi (amplop terenkripsi kalau passcode aktif)
 *
 * Yang disimpan bukan passcode, melainkan verifier (hash dari kunci turunan PBKDF2),
 * jadi verifier itu sendiri tidak bisa dipakai untuk mendekripsi data.
 */

export const KUNCI_AUTH = "keuangan-bisnis-pribadi:auth:v1";
export const KUNCI_TEMA = "keuangan-bisnis-pribadi:tema";

export const PANJANG_PASSCODE_MIN = 6;
export const PANJANG_PASSCODE_MAKS = 12;

/**
 * Pengaturan jalur pemulihan (kode pemulihan sekali-tampil).
 *
 * - `salt`/`iterasi`/`verifier`: verifier kode pemulihan, salt TERPISAH dari salt passcode.
 * - `iv`/`ct`: kunci data (hasil turunan passcode) yang dibungkus dengan kunci kode pemulihan,
 *   jadi kode pemulihan bisa membuka data tanpa passcode.
 *
 * Tidak ada kode pemulihan yang disimpan apa adanya; verifier tidak bisa dipakai membuka data
 * tanpa kode aslinya. Skema lengkapnya ada di README.
 */
export interface PengaturanPemulihan {
  salt: string;
  iterasi: number;
  verifier: string;
  iv: string;
  ct: string;
  dibuat: string;
}

export interface PengaturanAuth {
  versi: 1;
  salt: string;
  iterasi: number;
  verifier: string;
  /** Panjang passcode, dipakai untuk membuka kunci otomatis setelah digit terakhir. */
  panjang: number;
  /** Petunjuk bebas (opsional), mis. "tanggal lahir + 1". */
  petunjuk: string;
  /** 0 = tidak pernah terkunci otomatis. */
  kunciOtomatisMenit: number;
  dibuat: string;
  diperbarui: string;
  /**
   * Jalur masuk alternatif lewat kode pemulihan. Opsional: pengaturan lama
   * (passcode dibuat sebelum fitur ini ada) tidak memilikinya.
   */
  pemulihan?: PengaturanPemulihan;
}

function adaWindow(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function angkaMenitValid(nilai: unknown): number {
  return typeof nilai === "number" && Number.isFinite(nilai) && nilai >= 0 ? nilai : 15;
}

function normalkanPemulihan(nilai: unknown): PengaturanPemulihan | undefined {
  if (!nilai || typeof nilai !== "object") return undefined;
  const kandidat = nilai as Record<string, unknown>;
  if (
    typeof kandidat.salt !== "string" ||
    typeof kandidat.verifier !== "string" ||
    typeof kandidat.iv !== "string" ||
    typeof kandidat.ct !== "string" ||
    typeof kandidat.iterasi !== "number" ||
    kandidat.iterasi < 10_000
  ) {
    return undefined;
  }
  return {
    salt: kandidat.salt,
    iterasi: kandidat.iterasi,
    verifier: kandidat.verifier,
    iv: kandidat.iv,
    ct: kandidat.ct,
    dibuat: typeof kandidat.dibuat === "string" ? kandidat.dibuat : new Date().toISOString(),
  };
}

function normalkanPengaturan(nilai: unknown): PengaturanAuth | null {
  if (!nilai || typeof nilai !== "object") return null;
  const kandidat = nilai as Record<string, unknown>;
  if (
    typeof kandidat.salt !== "string" ||
    typeof kandidat.verifier !== "string" ||
    typeof kandidat.iterasi !== "number" ||
    kandidat.iterasi < 10_000
  ) {
    return null;
  }
  const sekarang = new Date().toISOString();
  return {
    versi: 1,
    salt: kandidat.salt,
    iterasi: kandidat.iterasi,
    verifier: kandidat.verifier,
    panjang:
      typeof kandidat.panjang === "number" &&
      kandidat.panjang >= PANJANG_PASSCODE_MIN &&
      kandidat.panjang <= PANJANG_PASSCODE_MAKS
        ? kandidat.panjang
        : PANJANG_PASSCODE_MIN,
    petunjuk: typeof kandidat.petunjuk === "string" ? kandidat.petunjuk : "",
    kunciOtomatisMenit: angkaMenitValid(kandidat.kunciOtomatisMenit),
    dibuat: typeof kandidat.dibuat === "string" ? kandidat.dibuat : sekarang,
    diperbarui: typeof kandidat.diperbarui === "string" ? kandidat.diperbarui : sekarang,
    ...(() => {
      const pemulihan = normalkanPemulihan(kandidat.pemulihan);
      return pemulihan ? { pemulihan } : {};
    })(),
  };
}

export function bacaPengaturanAuth(): PengaturanAuth | null {
  if (!adaWindow()) return null;
  try {
    const mentah = window.localStorage.getItem(KUNCI_AUTH);
    if (!mentah) return null;
    return normalkanPengaturan(JSON.parse(mentah));
  } catch {
    return null;
  }
}

export function tulisPengaturanAuth(pengaturan: PengaturanAuth): void {
  if (!adaWindow()) return;
  window.localStorage.setItem(KUNCI_AUTH, JSON.stringify(pengaturan));
}

export function hapusPengaturanAuth(): void {
  if (!adaWindow()) return;
  window.localStorage.removeItem(KUNCI_AUTH);
}

// ------------------------------------------------------------------- tema

export function bacaTemaTersimpan(): "terang" | "gelap" | null {
  if (!adaWindow()) return null;
  try {
    const nilai = window.localStorage.getItem(KUNCI_TEMA);
    if (nilai === "gelap" || nilai === "terang") return nilai;
    return null;
  } catch {
    return null;
  }
}

export function simpanTema(nilai: "terang" | "gelap"): void {
  if (!adaWindow()) return;
  try {
    window.localStorage.setItem(KUNCI_TEMA, nilai);
  } catch {
    /* abaikan: mode privat bisa menolak penulisan */
  }
}
