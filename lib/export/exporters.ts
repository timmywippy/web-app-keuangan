import type { Book, Transaction } from "../types";
import { BOOK_LABEL, BOOKS, TYPE_LABEL } from "../types";
import { formatTanggal, todayISO } from "../format";
import { ringkas, ringkasPerKategori, urutEkspor } from "../summary";

/**
 * Ekspor berjalan penuh di sisi klien: tidak ada data yang dikirim ke server.
 *
 * Cakupan buku (`CakupanEkspor`):
 * - `"gabungan"` (default): kedua buku. Excel-nya berisi sheet "Transaksi" (gabungan)
 *   ditambah sheet terpisah "Bisnis" dan "Pribadi".
 * - `"bisnis"` atau `"pribadi"`: hanya buku itu, untuk Excel maupun CSV.
 *
 * Cakupan juga menentukan nama berkas, mis. `keuangan-bisnis-2026-12-10.xlsx`,
 * `keuangan-pribadi-2026-12-10.csv`, `keuangan-gabungan-2026-12-10.xlsx`.
 */

export type CakupanEkspor = "gabungan" | Book;

export const CAKUPAN_LABEL: Record<CakupanEkspor, string> = {
  gabungan: "Bisnis & Pribadi",
  bisnis: "Bisnis",
  pribadi: "Pribadi",
};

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

/** Daftar transaksi yang masuk ke cakupan terpilih. */
export function saringCakupan(
  transactions: Transaction[],
  cakupan: CakupanEkspor = "gabungan",
): Transaction[] {
  if (cakupan === "gabungan") return transactions;
  return transactions.filter((tx) => tx.book === cakupan);
}

/** Buku yang ikut dalam cakupan terpilih. */
export function bukuDalamCakupan(cakupan: CakupanEkspor): Book[] {
  return cakupan === "gabungan" ? BOOKS : [cakupan];
}

/** Potongan nama berkas untuk cakupan terpilih. */
export function namaCakupan(cakupan: CakupanEkspor): string {
  return cakupan === "gabungan" ? "gabungan" : cakupan;
}

/** mis. `namaBerkas("xlsx", "pribadi")` -> `keuangan-pribadi-2026-12-10.xlsx` */
export function namaBerkas(
  ekstensi: string,
  cakupan: CakupanEkspor = "gabungan",
  tanggal: string = todayISO(),
): string {
  return `keuangan-${namaCakupan(cakupan)}-${tanggal}.${ekstensi}`;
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

/**
 * Ringkasan saldo untuk cakupan terpilih.
 * Kalau hanya satu buku yang diekspor, barisnya pun hanya buku itu (tanpa "Total Gabungan"
 * yang menyesatkan).
 */
export function barisRingkasan(
  transactions: Transaction[],
  cakupan: CakupanEkspor = "gabungan",
): (string | number)[][] {
  const { perBuku, total } = ringkas(saringCakupan(transactions, cakupan));
  const buku = bukuDalamCakupan(cakupan);
  const baris: (string | number)[][] = [KEPALA_RINGKASAN];

  for (const item of buku) {
    baris.push([
      BOOK_LABEL[item],
      perBuku[item].masuk,
      perBuku[item].keluar,
      perBuku[item].saldo,
      perBuku[item].jumlah,
    ]);
  }

  if (buku.length > 1) {
    baris.push(["Total Gabungan", total.masuk, total.keluar, total.saldo, total.jumlah]);
  }

  return baris;
}

export function barisKategori(
  transactions: Transaction[],
  cakupan: CakupanEkspor = "gabungan",
): (string | number)[][] {
  return [
    KEPALA_KATEGORI,
    ...ringkasPerKategori(saringCakupan(transactions, cakupan)).map((baris) => [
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

/** Isi CSV (teks mentah, belum termasuk BOM). Kolom "Buku" tetap ada sebagai penanda buku. */
export function bangunCsv(transactions: Transaction[], cakupan: CakupanEkspor = "gabungan"): string {
  const baris = [KEPALA_TRANSAKSI, ...barisTransaksi(saringCakupan(transactions, cakupan))];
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

export function unduhCsv(transactions: Transaction[], cakupan: CakupanEkspor = "gabungan"): void {
  // BOM UTF-8 supaya huruf beraksen tetap benar kalau dibuka di Excel.
  unduhBlob(
    ["\uFEFF", bangunCsv(transactions, cakupan)],
    "text/csv;charset=utf-8;",
    namaBerkas("csv", cakupan),
  );
}

type ModulXlsx = typeof import("xlsx");

const KOLOM_TRANSAKSI = [
  { wch: 12 },
  { wch: 10 },
  { wch: 8 },
  { wch: 20 },
  { wch: 16 },
  { wch: 34 },
  { wch: 22 },
];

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

/** Lembar "Transaksi": angka tetap numerik, bukan teks. */
function lembarDaftarTransaksi(XLSX: ModulXlsx, data: Transaction[]) {
  const isi = [KEPALA_TRANSAKSI, ...barisTransaksi(data)];
  const lembar = XLSX.utils.aoa_to_sheet(isi);
  lembar["!cols"] = KOLOM_TRANSAKSI;
  if (lembar["!ref"]) {
    const rentang = XLSX.utils.decode_range(lembar["!ref"]);
    pasangFormatRupiah(lembar, 4, 1, rentang.e.r, XLSX.utils.encode_cell);
  }
  return lembar;
}

export async function unduhXlsx(
  transactions: Transaction[],
  cakupan: CakupanEkspor = "gabungan",
): Promise<void> {
  const XLSX = await import("xlsx");
  const data = saringCakupan(transactions, cakupan);
  const bukuKerja = XLSX.utils.book_new();

  // Sheet 1: daftar transaksi sesuai cakupan (buku terpilih saja, atau keduanya).
  XLSX.utils.book_append_sheet(bukuKerja, lembarDaftarTransaksi(XLSX, data), "Transaksi");

  // Kalau keduanya diekspor, tambah sheet terpisah per buku supaya jelas terpisah.
  if (cakupan === "gabungan") {
    for (const item of BOOKS) {
      const bagian = data.filter((tx) => tx.book === item);
      XLSX.utils.book_append_sheet(bukuKerja, lembarDaftarTransaksi(XLSX, bagian), BOOK_LABEL[item]);
    }
  }

  // Sheet ringkasan saldo (hanya buku yang ikut diekspor).
  const lembarRingkasan = XLSX.utils.aoa_to_sheet(barisRingkasan(transactions, cakupan));
  lembarRingkasan["!cols"] = [{ wch: 16 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
  if (lembarRingkasan["!ref"]) {
    const rentang = XLSX.utils.decode_range(lembarRingkasan["!ref"]);
    for (const kolom of [1, 2, 3]) {
      pasangFormatRupiah(lembarRingkasan, kolom, 1, rentang.e.r, XLSX.utils.encode_cell);
    }
  }
  XLSX.utils.book_append_sheet(bukuKerja, lembarRingkasan, "Ringkasan");

  // Sheet rekap per kategori (ikut cakupan).
  const lembarKategori = XLSX.utils.aoa_to_sheet(barisKategori(transactions, cakupan));
  lembarKategori["!cols"] = [{ wch: 10 }, { wch: 8 }, { wch: 22 }, { wch: 16 }, { wch: 16 }];
  if (lembarKategori["!ref"]) {
    const rentang = XLSX.utils.decode_range(lembarKategori["!ref"]);
    pasangFormatRupiah(lembarKategori, 3, 1, rentang.e.r, XLSX.utils.encode_cell);
  }
  XLSX.utils.book_append_sheet(bukuKerja, lembarKategori, "Per Kategori");

  XLSX.writeFile(bukuKerja, namaBerkas("xlsx", cakupan), { compression: true });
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
 *
 * Cadangan ini selalu memuat KEDUA buku, karena dipakai untuk memulihkan seluruh data
 * (pemulihan mengganti isi aplikasi). Kalau perlu berkas per buku, pakai Excel/CSV.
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
    namaBerkas("json", "gabungan"),
  );
}
