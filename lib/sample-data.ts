import type { TransactionInput } from "./types";
import { geserHari, todayISO } from "./format";

/**
 * Contoh data untuk mencoba aplikasi tanpa mengetik dari nol.
 * Tanggalnya relatif terhadap hari ini supaya selalu terlihat masuk akal.
 */
export function contohTransaksi(): TransactionInput[] {
  const hari0 = todayISO();
  const h = (mundur: number) => geserHari(hari0, -mundur);

  return [
    {
      book: "bisnis",
      type: "masuk",
      date: h(12),
      amount: 8500000,
      category: "Penjualan",
      note: "Pesanan katering kantor",
    },
    {
      book: "bisnis",
      type: "keluar",
      date: h(11),
      amount: 2400000,
      category: "Bahan Baku",
      note: "Belanja bahan mingguan",
    },
    {
      book: "bisnis",
      type: "masuk",
      date: h(7),
      amount: 4250000,
      category: "Jasa",
      note: "Jasa perawatan bulanan",
    },
    {
      book: "bisnis",
      type: "keluar",
      date: h(5),
      amount: 3100000,
      category: "Gaji Karyawan",
      note: "Gaji 2 orang karyawan",
    },
    {
      book: "bisnis",
      type: "keluar",
      date: h(3),
      amount: 650000,
      category: "Operasional",
      note: "Listrik, air, internet",
    },
    {
      book: "pribadi",
      type: "masuk",
      date: h(10),
      amount: 7000000,
      category: "Gaji",
      note: "Gaji bulanan",
    },
    {
      book: "pribadi",
      type: "keluar",
      date: h(6),
      amount: 1450000,
      category: "Belanja Harian",
      note: "Belanja bulanan rumah",
    },
    {
      book: "pribadi",
      type: "keluar",
      date: h(2),
      amount: 420000,
      category: "Transportasi",
      note: "Bensin dan tol",
    },
  ];
}
