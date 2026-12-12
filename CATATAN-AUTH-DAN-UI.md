# Catatan Auth & UI/UX — Web App Keuangan (Bisnis & Pribadi)

Tanggal: 10 Desember 2026. Situs: https://timmywippy.github.io/web-app-keuangan/ (repo `timmywippy/web-app-keuangan`, branch `main`, deploy otomatis lewat GitHub Actions).

## 1. Cara kerja auth (tanpa backend, tetap statis)

Karena aplikasi ini static export di GitHub Pages dan datanya local-first di browser, auth dibuat sebagai **gerbang passcode lokal**, bukan login cloud:

- **Sekali setup.** Saat pertama dibuka, aplikasi meminta passcode 6–12 angka (boleh sekalian isi petunjuk dan pilihan kunci otomatis 1/5/15/30 menit). Ada tombol "Lewati dulu, lanjut tanpa passcode" supaya data lama tetap bisa dibuka tanpa dipaksa.
- **Yang disimpan lokal** (`keuangan-bisnis-pribadi:auth:v1`): salt acak, jumlah iterasi, **verifier** (SHA-256 dari kunci turunan), panjang passcode, petunjuk, auto-lock. Passcode aslinya **tidak pernah disimpan**.
- **Kunci diturunkan** dengan PBKDF2-SHA256 (210.000 iterasi, salt 16 byte) → kunci AES-GCM 256-bit. Verifikasi passcode membandingkan verifier dengan perbandingan waktu tetap.
- **Data ikut dienkripsi.** Begitu passcode aktif, seluruh catatan ditulis ke `keuangan-bisnis-pribadi:v1` sebagai amplop `{v:2, enc:"AES-GCM", iv, ct}`. Data lama berbentuk array polos **dimigrasi otomatis** (dienkripsi saat unlock/aktivasi), jadi tidak ada data yang hilang.
- **Sesi hanya di memori.** Kunci hidup di React state; muat ulang halaman = terkunci lagi. Ada auto-lock saat idle dan tombol "Kunci sekarang".
- **Kalau lupa passcode**, data tidak bisa dibuka lewat passcode (memang begitu enkripsi). Sejak 12 Des 2026 ada **kode pemulihan sekali-tampil** (dibuat bersamaan dengan passcode) yang bisa membuka data lokal atau dipakai membuat passcode baru, plus jalur lama: pulihkan dari **cadangan .json** atau reset. Kalau file pengaturan auth hilang sementara data masih terenkripsi, aplikasi masuk **mode pemulihan** (bukan layar kunci tanpa jalan keluar).
- Ganti/matikan passcode ada di panel **Keamanan** (ganti = enkripsi ulang dengan kunci baru; matikan = data kembali plaintext dan harus memasukkan passcode dulu).
- Web Crypto butuh HTTPS yang aman (GitHub Pages & localhost sudah aman). Kalau browser tidak mendukung, aplikasi menawarkan "lanjut tanpa passcode".

Trade-off yang dipilih: ini bukan autentikasi multi-pengguna sungguhan — siapa pun yang tahu passcode dan bisa membuka browser itu bisa melihat data. Untuk aplikasi keuangan pribadi yang datanya tidak pernah keluar dari perangkat, ini memberi perlindungan nyata (data terenkripsi at-rest) tanpa server, biaya, atau risiko kebocoran di backend.

## 2. Pola desain dari recent.design yang dipakai

1. **Color-State Buffer Bar** — bar tipis berwarna berubah sesuai kesehatan arus (sehat → waspada → ketat → defisit), dipakai di hero saldo dan tiap kartu buku.
2. **Micro-Data-Viz Status Toast** — notifikasi berbentuk pill melayang di atas (gaya dynamic island) dengan sparkline mini untuk simpul/ubah/hapus/ekspor.
3. **Hover-Preview Timeline** — daftar transaksi sebagai garis waktu per tanggal; hover (desktop) atau tap (mobile) memunculkan kartu pratinjau.
4. **Dynamic-Island Confirmation Pill** — konfirmasi ringkas berbentuk pil untuk aksi berisiko, bukan dialog kaku.
5. **Bahasa visual umum feed recent.design**: off-white/near-black, kartu putih dengan border 1px tipis, satu aksen violet-indigo, angka tabular, radius ~1rem, tanpa bayangan tebal. Tema gelap/terang dengan skrip anti-kedip.

## 3. Struktur & fitur

- Tetap semua bahasa Indonesia, tetap static export (`output: "export"`, `basePath` dari `NEXT_PUBLIC_BASE_PATH`).
- Dua tampilan daftar: **Garis waktu** (default) dan **Tabel**, ditambah filter buku/tipe/bulan + pencarian.
- Ekspor Excel/CSV sekarang bisa **dipilih per buku** (Keduanya / hanya Bisnis / hanya Pribadi) — lihat bagian 4 — plus **cadangan .json** dan pemulihan dari `.json`.
- Berkas baru utama: `lib/auth/{crypto,authStore,kodePemulihan,AuthContext}`, `lib/cadangan/pengingat.ts`, `lib/storage/localStore.ts` (sadar-enkripsi), `lib/store/useTransactions.ts`, `lib/ui/toast.tsx`, `lib/buffer.ts`, dan komponen `AuthGate`, `LockScreen`, `KodePemulihanDialog`, `KeamananPanel`, `PengingatCadangan`, `HeroSaldo`, `BalanceCards`, `BufferBar`, `TransactionTimeline`, `TransactionTable`, `ExportPanel`, `ThemeToggle`, `FinanceApp`.
- Kunci penyimpanan tetap sama (`keuangan-bisnis-pribadi:v1`), jadi data pengguna lama langsung terbaca.

## 4. Ekspor per buku (pembaruan 10 Des 2026)

Panel **Ekspor & data** kini punya tiga pilihan buku: **Keduanya**, **Bisnis**, **Pribadi**. Pilihan ini menentukan isi berkas sekaligus nama berkasnya.

- **Excel (.xlsx)**
  - **Keduanya** -> satu berkas, lima sheet: `Transaksi` (gabungan, ada kolom `Buku`), `Bisnis`, `Pribadi`, `Ringkasan`, `Per Kategori`.
  - **Satu buku** -> satu berkas, tiga sheet yang sudah disaring: `Transaksi`, `Ringkasan` (hanya baris buku itu, jadi tanpa baris "Total Gabungan"), `Per Kategori`.
- **CSV** tetap satu berkas dengan kolom `Buku`, sudah disaring sesuai pilihan, pemisah `;`, dan BOM UTF-8.
- **Cadangan `.json`** selalu memuat **kedua buku** (`keuangan-gabungan-<tanggal>.json`). Alasannya teknis: pemulihan lewat `gantiSemua` mengganti **seluruh** data, jadi berkas setengah buku akan menghapus buku lainnya. UI menuliskannya apa adanya: "Untuk berkas per buku, pakai Excel atau CSV."
- **Nama berkas mencerminkan pilihan**: `keuangan-gabungan-2026-12-10.xlsx`, `keuangan-bisnis-2026-12-10.xlsx`, `keuangan-pribadi-2026-12-10.csv`, `keuangan-gabungan-2026-12-10.json`.
- **Gabungan dengan centang "Hanya ekspor yang sedang tampil"**: dasar = hasil filter, lalu disaring lagi sesuai pilihan buku. Kalau hasilnya kosong, tombol ekspor dimatikan dan panel menjelaskan ("Belum ada transaksi <label> untuk diekspor pada pilihan ini"), termasuk catatan berapa transaksi buku lain yang tidak ikut.
- Setelah ekspor, panel menampilkan "Terakhir diekspor: <nama berkas>".
- Berkas lama (`.xlsx`/`.csv`/`.json` versi sebelumnya) dan data lama tetap valid: format kolom, perhitungan saldo, dan kunci penyimpanan tidak berubah.

## 5. Status deploy

- Commit auth + UI: `546afae` (10 Des 2026, "Tambah auth passcode lokal + enkripsi data, rombak UI/UX ...").
- Commit ekspor per buku: `3b582309` di branch `main` repo `timmywippy/web-app-keuangan` ("Ekspor per buku: Excel/CSV bisa dipilih Bisnis atau Pribadi saja (cadangan .json tetap dua buku)"), plus README bagian ekspor. Ada satu commit perantara (`e16eff14`) yang build-nya gagal karena isi blob yang dikirim lewat API Git Data tidak valid; commit itu langsung ditimpa oleh `3b582309`, dan situs live tidak sempat rusak karena langkah publish di-skip saat build gagal.
- Workflow GitHub Actions: **completed / success**, situs live sudah memuat versi baru.
- Diverifikasi langsung dari internet (`https://timmywippy.github.io/web-app-keuangan/`) dengan Chromium headless: **36/36** pemeriksaan lulus, 0 error konsol. Cakupannya: gerbang passcode & setup, contoh data, tiga pilihan ekspor, nama berkas `keuangan-{gabungan,bisnis,pribadi}-2026-12-10.{xlsx,csv,json}`, isi sheet xlsx (gabungan 5 sheet, satu buku 3 sheet), jumlah baris per sheet, CSV per buku, cadangan .json dua buku, tambah transaksi, pencarian, tampilan tabel, tema gelap, kunci & buka, reload tetap terkunci.
- `package-lock.json` tidak berubah; komponen lama `components/TransactionList.tsx` sudah tidak ada di repo; README repo sudah menyebut pilihan ekspor per buku.

## 6. Hasil pengujian

- `tsc --noEmit`: bersih. `next build`: sukses (static export, 4 halaman).
- Diuji otomatis di Chromium headless lewat Chrome DevTools Protocol: **35/35** pemeriksaan alur utama lulus (setup passcode, tambah/ubah/hapus, filter buku/tipe/bulan/pencarian, ubah tampilan garis waktu ↔ tabel, saldo, ekspor .xlsx/CSV/.json, kunci & buka, passcode salah ditolak, reload tetap terkunci, ganti passcode, tanpa error konsol/exception).
- Uji migrasi & pemulihan: **12/12** lulus (data array polos lama terbaca, dimigrasi jadi terenkripsi, teks asli hilang dari localStorage, skenario pengaturan auth hilang → mode pemulihan, reset).
- Uji ekspor per buku (lokal, hasil build `out/` di-serve pada subfolder seperti di GitHub Pages): **63/63** lulus. Termasuk membaca ulang berkas hasil unduhan: sheet xlsx gabungan 5 sheet vs satu buku 3 sheet, jumlah baris tiap sheet, isi `Ringkasan`, CSV per buku (tanpa menyebut buku lain), BOM UTF-8, serta regresi tambah/ubah/hapus, filter, pencarian, saldo, kunci & buka, dan reload tetap terkunci.
- Uji live GitHub Pages dengan harness khusus (Chromium headless + CDP): **36/36** lulus, 0 error konsol.

## 7. Cara update berikutnya

1. Ubah kode di repo `web-app-keuangan` (folder root proyek). Jangan commit `node_modules/`, `.next/`, `out/`.
2. Kalau ada perubahan yang butuh basePath: build lokal dengan `NEXT_PUBLIC_BASE_PATH=/web-app-keuangan npm run build` untuk cek, tapi deploy tetap dijalankan Actions.
3. `git add -A && git commit -m "..." && git push origin main` (atau unggah langsung ke branch `main` lewat API GitHub).
4. Tunggu ±1 menit, GitHub Actions menjalankan `npm ci && npm run build` dengan `NEXT_PUBLIC_BASE_PATH=/web-app-keuangan` lalu mem-publish ke Pages. Cek https://timmywippy.github.io/web-app-keuangan/ — kalau masih versi lama, buka dengan `?v=2` atau hard refresh (aspek cache).
5. Kalau mengubah fitur ekspor, pakai satu tipe `CakupanEkspor` ("gabungan" | Book) yang sama di `lib/export/exporters.ts` (nama berkas + isi berkas) dan `components/ExportPanel.tsx` (UI), supaya pilihan di layar dan isi berkas tidak pernah beda.
6. Catatan penting: data pengguna terikat pada **alamat situs** (localStorage per-origin). Pindah domain berarti perlu ekspor/impor cadangan `.json`.

## 8. Kode pemulihan, peringatan lupa passcode, pengingat cadangan (12 Des 2026)

Ringkasnya (versi lengkap ada di README, bagian "Fitur keamanan"):

- **Kode pemulihan sekali-tampil.** Saat passcode dibuat/diganti, `buatPemulihan()` membuat kode 12 karakter
  (`ABCDEFGHJKMNPQRSTVWXYZ23456789`, ≈59 bit) dan menurunkan `Kc` dengan PBKDF2-SHA256 210.000 iterasi
  memakai **salt terpisah** dari salt passcode → simpan `verifier = SHA-256(Kc)` plus kunci data yang
  dibungkus AES-GCM 256 (`{iv, ct}`) di field `pemulihan` pada `keuangan-bisnis-pribadi:auth:v1`.
  Kode hanya muncul sekali (`kodePemulihanBaru` di state memori → dialog `KodePemulihanDialog`), lalu
  hilang; setelah itu aplikasi hanya bisa memverifikasi, tidak bisa menampilkan ulang.
- **Jalur masuk alternatif & reset.** Layar `Masuk dengan kode pemulihan` (`bukaDenganKodePemulihan`)
  memverifikasi verifier, membuka bungkusan kunci data, lalu membuka aplikasi. Dari sana panel Keamanan
  menawarkan `aturPasscodeBaru` — kunci data baru dibungkus ulang dengan kode yang sama (`balutKembali`),
  jadi data tidak hilang dan kode lama tetap berlaku. Selama sesi itu, kunci `Kc` disimpan di ref memori
  supaya tidak perlu mengetik kode lagi saat passcode diganti (`ubahPasscode`).
- **Peringatan lupa passcode.** Layar setup dan layar kunci (tautan "Lupa passcode?") menulis tegas bahwa
  passcode tidak bisa dipulihkan, dan menyebut dua penyelamat: cadangan `.json` dan kode pemulihan.
- **Pengingat cadangan `.json`.** Status terpisah `keuangan-bisnis-pribadi:cadangan:v1`
  (`{terakhirEkspor, jumlahSaatItu, tundaSampai}`) dihitung `lib/cadangan/pengingat.ts`; kartu
  `PengingatCadangan` muncul di bawah kartu saldo, bisa langsung ekspor atau ditunda 7 hari. Tidak ada
  perubahan format ekspor/CSV/Excel, hanya pencatatan waktu (callback `onCadanganEkspor` dari ExportPanel
  dan tombol di kartu).
