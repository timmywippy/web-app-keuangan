/**
 * Pengingat cadangan `.json` — pengingat lembut, bukan gerbang.
 *
 * Aplikasi ini tidak punya server: data hidup di localStorage browser, dan membersihkan
 * data situs / berganti perangkat berarti catatan hilang. Karena itu aplikasi mengingatkan
 * kapan terakhir kali cadangan `.json` diekspor, tanpa memaksa atau memblokir pekerjaan.
 *
 * Aturan pengingat (semuanya dihitung lokal, tanpa jaringan):
 * - belum ada transaksi -> tidak ada pengingat;
 * - belum pernah mengekspor cadangan padahal sudah ada transaksi -> ingatkan;
 * - cadangan terakhir sudah lewat 7 hari -> ingatkan;
 * - sudah ada 15 transaksi baru sejak cadangan terakhir -> ingatkan;
 * - tombol "Nanti saja" menunda pengingat 7 hari.
 *
 * Format ekspor/CSV/Excel yang sudah live tidak disentuh: statusnya hanya pencatat waktu.
 */

export const KUNCI_CADANGAN = "keuangan-bisnis-pribadi:cadangan:v1";
export const HARI_PENGINGAT = 7;
export const TAMBAHAN_PENGINGAT = 15;
export const HARI_TUNDA = 7;

const SEHARI_MS = 24 * 60 * 60 * 1000;

export interface StatusCadangan {
  terakhirEkspor: string | null;
  jumlahSaatItu: number;
  tundaSampai: string | null;
}

export interface InfoPengingat {
  tampil: boolean;
  terlambat: boolean;
  judul: string;
  pesan: string;
}

const KOSONG: StatusCadangan = { terakhirEkspor: null, jumlahSaatItu: 0, tundaSampai: null };
const TANPA_PENGINGAT: InfoPengingat = { tampil: false, terlambat: false, judul: "", pesan: "" };

function adaWindow(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function bacaStatusCadangan(): StatusCadangan {
  if (!adaWindow()) return KOSONG;
  try {
    const mentah = window.localStorage.getItem(KUNCI_CADANGAN);
    if (!mentah) return KOSONG;
    const nilai: unknown = JSON.parse(mentah);
    if (!nilai || typeof nilai !== "object") return KOSONG;
    const kandidat = nilai as Record<string, unknown>;
    return {
      terakhirEkspor: typeof kandidat.terakhirEkspor === "string" ? kandidat.terakhirEkspor : null,
      jumlahSaatItu:
        typeof kandidat.jumlahSaatItu === "number" && Number.isFinite(kandidat.jumlahSaatItu)
          ? kandidat.jumlahSaatItu
          : 0,
      tundaSampai: typeof kandidat.tundaSampai === "string" ? kandidat.tundaSampai : null,
    };
  } catch {
    return KOSONG;
  }
}

function tulisStatusCadangan(status: StatusCadangan): StatusCadangan {
  if (!adaWindow()) return status;
  try {
    window.localStorage.setItem(KUNCI_CADANGAN, JSON.stringify(status));
  } catch {
    /* abaikan: mode privat bisa menolak penulisan */
  }
  return status;
}

/** Catat bahwa cadangan `.json` baru saja diekspor. */
export function catatCadangan(jumlah: number, sekarang: number = Date.now()): StatusCadangan {
  return tulisStatusCadangan({
    terakhirEkspor: new Date(sekarang).toISOString(),
    jumlahSaatItu: Number.isFinite(jumlah) && jumlah > 0 ? jumlah : 0,
    tundaSampai: null,
  });
}

/** Tunda pengingat (tombol "Nanti saja"). */
export function tundaPengingat(sekarang: number = Date.now()): StatusCadangan {
  return tulisStatusCadangan({
    ...bacaStatusCadangan(),
    tundaSampai: new Date(sekarang + HARI_TUNDA * SEHARI_MS).toISOString(),
  });
}

function hariSejak(iso: string, sekarang: number): number | null {
  const waktu = Date.parse(iso);
  if (!Number.isFinite(waktu)) return null;
  return Math.max(0, Math.floor((sekarang - waktu) / SEHARI_MS));
}

export function cekPengingatCadangan(
  status: StatusCadangan,
  jumlahTransaksi: number,
  sekarang: number = Date.now(),
): InfoPengingat {
  if (jumlahTransaksi <= 0) return TANPA_PENGINGAT;

  if (status.tundaSampai) {
    const sampai = Date.parse(status.tundaSampai);
    if (Number.isFinite(sampai) && sampai > sekarang) return TANPA_PENGINGAT;
  }

  if (!status.terakhirEkspor) {
    return {
      tampil: true,
      terlambat: false,
      judul: "Belum ada cadangan .json",
      pesan: `${jumlahTransaksi} transaksi tercatat hanya di browser ini. Ekspor cadangan .json sekali supaya data bisa dipulihkan kalau situs dibersihkan atau ganti perangkat.`,
    };
  }

  const hari = hariSejak(status.terakhirEkspor, sekarang);
  if (hari !== null && hari >= HARI_PENGINGAT) {
    return {
      tampil: true,
      terlambat: true,
      judul: `Cadangan terakhir ${hari} hari lalu`,
      pesan: `Cadangan .json terakhir dibuat ${hari} hari lalu. Ekspor lagi supaya perubahan terbaru ikut tersimpan di berkas.`,
    };
  }

  const baru = jumlahTransaksi - status.jumlahSaatItu;
  if (baru >= TAMBAHAN_PENGINGAT) {
    return {
      tampil: true,
      terlambat: false,
      judul: `Ada ${baru} transaksi baru sejak cadangan terakhir`,
      pesan: "Ekspor cadangan .json supaya catatan terbaru tidak hanya menggantung di browser ini.",
    };
  }

  return TANPA_PENGINGAT;
}
