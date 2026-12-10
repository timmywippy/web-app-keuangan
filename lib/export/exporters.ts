import type { Transaction } from "../types";
import { BOOK_LABEL, TYPE_LABEL } from "../types";
import { formatTanggal, todayISO } from "../format";
import { ringkas, ringkasPerKategori, urutEkspor } from "../summary";

/**
 * Ekspor berjalan penuh di sisi klien: tidak ada data yang dikirim ke server.
 *
 * - Excel (.xlsx) via SheetJS, terdiri dari 3 sheet: Transaksi, Ringkasan, Per Kategori.
 * - CSV sebagai cadangan, pemisah titik-koma (;) agar rapi di Excel berbahasa Indonesia.
 */

export const KEPALA_TRANSAKSI = [
  "Tanggal",
  "Buku",
  "Tipe",
  "Kategori",
  "Jumlah (Rp)",
  "Catatan",
  "Terakhir diubah",
];

export const KEPALA_RINGKASAN = ["Buku", "Total Masuk (Rp)", "Total Keluar (Rp)", "Saldo (Rp)", "Jumlah Transaksi"];
export const KEPALA_KATEGORI = ["Buku", "Tipe", "Kategori", "Total (Rp)", "Jumlah Transaksi"];

export function namaBerkas(ekstensi: string, tanggal: string = todayISO()): string {
  return `keuangan-${tanggal}.${ekstensi}`;
}

/** Baris siap pakai (dipakai untuk xlsx maupun CSV). */
export function barisTransaksi(transactions: Transaction[]): (string | number)[][] {
  return urutEkspor(transactions).map((tx) => [
    tx.date,
    BOOK_LABEL[tx.book],
    TYPE_LABEL[tx.type],
    tx.category,
    tx.amount,
    tx.note,
    tx.updatedAt,
  ]);
}

export function barisRingkasan(transactions: Transaction[]): (string | number)[][] {
  const { perBuku, total } = ringkas(transactions);
  return [
    KEPALA_RINGKASAN,
    ["Bisnis", perBuku.bisnis.masuk, perBuku.bisnis.keluar, perBuku.bisnis.saldo, perBuku.bisnis.jumlah],
    ["Pribadi", perBuku.pribadi.masuk, perBuku.pribadi.keluar, perBuku.pribadi.saldo, perBuku.pribadi.jumlah],
    ["Total Gabungan", total.masuk, total.keluar, total.saldo, total.jumlah],
  ];
}

export function barisKategori(transactions: Transaction[]): (string | number)[][] {
  return [
    KEPALA_KATEGORI,
    ...ringkasPerKategori(transactions).map((baris) => [
      BOOK_LABEL[baris.book],
      TYPE_LABEL[baris.type],
      baris.category,
      baris.total,
      baris.jumlah,
    ]),
  ];
}

function selCsv(nilai: string | number): string {
  const teks = `${nilai}`;
  if (/[";\r\n]/.test(teks)) {
    return `"${teks.replace(/"/g, '""')}"`;
  }
  return teks;
}

/** Isi CSV (teks mentah, belum termasuk BOM). */
export function bangunCsv(transactions: Transaction[]): string {
  const baris = [KEPALA_TRANSAKSI, ...barisTransaksi(transactions)];
  return baris.map((kolom) => kolom.map((sel) => selCsv(sel)).join(";")).join("\r\n");
}

function unduhBlob(isi: BlobPart[], tipe: string, nama: string): void {
  const blob = new Blob(isi, { type: tipe });
  const url = URL.createObjectURL(blob);
  const tautan = document.createElement("a");
  tautan.href = url;
  tautan.download = nama;
  document.body.appendChild(tautan);
  tautan.click();
  tautan.remove();
  // Beri jeda sedikit sebelum melepas URL-nya.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function unduhCsv(transactions: Transaction[]): void {
  // BOM UTF-8 supaya huruf beraksen tetap benar kalau dibuka di Excel.
  unduhBlob(["\uFEFF", bangunCsv(transactions)], "text/csv;charset=utf-8;", namaBerkas("csv"));
}

function pasangFormatRupiah(
  lembar: Record<string, unknown>,
  kolom: number,
  mulaiBaris: number,
  sampaiBaris: number,
  encodeCell: (alamat: { c: number; r: number }) => string,
): void {
  for (let baris = mulaiBaris; baris <= sampaiBaris; baris += 1) {
    const sel = lembar[encodeCell({ c: kolom, r: baris })] as { z?: string } | undefined;
    if (sel) sel.z = '"Rp"#,##0';
  }
}

export async function unduhXlsx(transactions: Transaction[]): Promise<void> {
  const XLSX = await import("xlsx");
  const bukuKerja = XLSX.utils.book_new();

  // Sheet 1: daftar transaksi (angka tetap numerik, bukan teks).
  const isiTransaksi = [KEPALA_TRANSAKSI, ...barisTransaksi(transactions)];
  const lembarTransaksi = XLSX.utils.aoa_to_sheet(isiTransaksi);
  lembarTransaksi["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 8 },
    { wch: 20 },
    { wch: 16 },
    { wch: 34 },
    { wch: 22 },
  ];
  if (lembarTransaksi["!ref"]) {
    const rentang = XLSX.utils.decode_range(lembarTransaksi["!ref"]);
    pasangFormatRupiah(lembarTransaksi, 4, 1, rentang.e.r, XLSX.utils.encode_cell);
  }
  XLSX.utils.book_append_sheet(bukuKerja, lembarTransaksi, "Transaksi");

  // Sheet 2: ringkasan saldo per buku + total.
  const lembarRingkasan = XLSX.utils.aoa_to_sheet(barisRingkasan(transactions));
  lembarRingkasan["!cols"] = [{ wch: 16 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
  if (lembarRingkasan["!ref"]) {
    const rentang = XLSX.utils.decode_range(lembarRingkasan["!ref"]);
    for (const kolom of [1, 2, 3]) {
      pasangFormatRupiah(lembarRingkasan, kolom, 1, rentang.e.r, XLSX.utils.encode_cell);
    }
  }
  XLSX.utils.book_append_sheet(bukuKerja, lembarRingkasan, "Ringkasan");

  // Sheet 3: rekap per kategori.
  const lembarKategori = XLSX.utils.aoa_to_sheet(barisKategori(transactions));
  lembarKategori["!cols"] = [{ wch: 10 }, { wch: 8 }, { wch: 22 }, { wch: 16 }, { wch: 16 }];
  if (lembarKategori["!ref"]) {
    const rentang = XLSX.utils.decode_range(lembarKategori["!ref"]);
    pasangFormatRupiah(lembarKategori, 3, 1, rentang.e.r, XLSX.utils.encode_cell);
  }
  XLSX.utils.book_append_sheet(bukuKerja, lembarKategori, "Per Kategori");

  XLSX.writeFile(bukuKerja, namaBerkas("xlsx"), { compression: true });
}

/** Ringkasan singkat untuk ditampilkan di UI (mis. "7 transaksi, 1 Des - 9 Des 2026"). */
export function rentangTanggal(transactions: Transaction[]): string {
  if (transactions.length === 0) return "belum ada data";
  const tanggal = urutEkspor(transactions).map((tx) => tx.date);
  const awal = tanggal[0];
  const akhir = tanggal[tanggal.length - 1];
  if (awal === akhir) return formatTanggal(awal);
  return `${formatTanggal(awal)} - ${formatTanggal(akhir)}`;
}

// ------------------------------------------------- cadangan .json (restore)

export interface CadanganJson {
  aplikasi: "keuangan-bisnis-pribadi";
  versi: 1;
  diekspor: string;
  transaksi: Transaction[];
}

/**
 * Cadangan .json: berisi data apa adanya (sudah didekripsi) supaya bisa dipulihkan
 * di browser lain atau setelah data lokal terhapus. Simpan berkas ini di tempat aman,
 * karena isinya tidak terkunci.
 */
export function bangunCadanganJson(transactions: Transaction[]): string {
  const isi: CadanganJson = {
    aplikasi: "keuangan-bisnis-pribadi",
    versi: 1,
    diekspor: new Date().toISOString(),
    transaksi: urutEkspor(transactions),
  };
  return JSON.stringify(isi, null, 2);
}

export function unduhCadanganJson(transactions: Transaction[]): void {
  unduhBlob(
    [bangunCadanganJson(transactions)],
    "application/json;charset=utf-8;",
    namaBerkas("json"),
  );
}
