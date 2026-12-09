// Helper format angka & tanggal dengan gaya Indonesia.

const NAMA_BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

const NAMA_BULAN_PANJANG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const pemisahRibuan = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

/** 1234567 -> "1.234.567" */
export function formatAngka(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return pemisahRibuan.format(Math.round(value));
}

/** 1234567 -> "Rp 1.234.567" */
export function formatRupiah(value: number): string {
  const negatif = value < 0;
  return `${negatif ? "-" : ""}Rp ${formatAngka(Math.abs(value))}`;
}

/** 1234567 -> "+Rp 1.234.567" atau "-Rp 1.234.567" */
export function formatRupiahSigned(value: number): string {
  if (value === 0) return formatRupiah(0);
  return `${value > 0 ? "+" : "-"}Rp ${formatAngka(Math.abs(value))}`;
}

/** "2026-12-09" -> "9 Des 2026". Aman dari pergeseran zona waktu. */
export function formatTanggal(date: string): string {
  const [tahun, bulan, hari] = date.split("-").map((bagian) => Number(bagian));
  if (!tahun || !bulan || !hari) return date;
  return `${hari} ${NAMA_BULAN_SINGKAT[bulan - 1] ?? bulan} ${tahun}`;
}

/** "2026-12" -> "Desember 2026" */
export function formatBulan(monthKey: string): string {
  const [tahun, bulan] = monthKey.split("-").map((bagian) => Number(bagian));
  if (!tahun || !bulan) return monthKey;
  return `${NAMA_BULAN_PANJANG[bulan - 1] ?? bulan} ${tahun}`;
}

/** Tanggal hari ini dalam zona waktu perangkat, format YYYY-MM-DD. */
export function todayISO(): string {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = `${sekarang.getMonth() + 1}`.padStart(2, "0");
  const hari = `${sekarang.getDate()}`.padStart(2, "0");
  return `${tahun}-${bulan}-${hari}`;
}

/** Tambah/kurangi hari dari tanggal YYYY-MM-DD. */
export function geserHari(date: string, jumlahHari: number): string {
  const [tahun, bulan, hari] = date.split("-").map((bagian) => Number(bagian));
  const dasar = new Date(Date.UTC(tahun, bulan - 1, hari));
  dasar.setUTCDate(dasar.getUTCDate() + jumlahHari);
  return dasar.toISOString().slice(0, 10);
}

/** "1.234.567" atau "Rp 1.234.567" -> 1234567 */
export function parseJumlah(input: string): number {
  const hanyaAngka = input.replace(/[^\d]/g, "");
  if (!hanyaAngka) return 0;
  return Number(hanyaAngka);
}
