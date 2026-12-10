/**
 * "Color-State Buffer Bar" (pola dari recent.design: Position Health Screen).
 *
 * Ide aslinya: satu bar yang berubah warna mengikuti tingkat pemakaian, jadi kondisi
 * keuangan bisa dibaca sekali lirik tanpa membaca angka.
 *
 * Di sini: seberapa besar pemasukan yang sudah terpakai oleh pengeluaran.
 *   <= 70%  : sehat    (hijau)
 *   <= 85%  : perhatikan (kuning)
 *   <= 100% : ketat     (oranye)
 *   > 100%  : defisit   (merah)
 */

export type NadaBuffer = "kosong" | "sehat" | "waspada" | "ketat" | "defisit";

export interface StatusBuffer {
  nada: NadaBuffer;
  label: string;
  warna: string;
  /** Pengeluaran / pemasukan (1 = seluruh pemasukan terpakai). */
  persen: number;
  keterangan: string;
}

const WARNA: Record<NadaBuffer, string> = {
  kosong: "#8b8f9c",
  sehat: "#10b981",
  waspada: "#f5a524",
  ketat: "#f97316",
  defisit: "#f04438",
};

export function statusBuffer(masuk: number, keluar: number): StatusBuffer {
  if (masuk <= 0 && keluar <= 0) {
    return {
      nada: "kosong",
      label: "Belum ada arus",
      warna: WARNA.kosong,
      persen: 0,
      keterangan: "Belum ada pemasukan atau pengeluaran.",
    };
  }

  const persen = masuk > 0 ? keluar / masuk : 1;
  let nada: NadaBuffer = "sehat";
  let label = "Sehat";
  if (persen > 1) {
    nada = "defisit";
    label = "Defisit";
  } else if (persen > 0.85) {
    nada = "ketat";
    label = "Ketat";
  } else if (persen > 0.7) {
    nada = "waspada";
    label = "Perhatikan";
  }

  const keterangan =
    masuk > 0
      ? `${Math.round(persen * 100)}% dari pemasukan sudah terpakai`
      : "Ada pengeluaran tanpa pemasukan";

  return { nada, label, warna: WARNA[nada], persen, keterangan };
}
