# Keuangan Bisnis & Pribadi (local-first, siap GitHub Pages)

Catat keuangan **bisnis** dan **pribadi** dalam satu tempat. Semua data disimpan lokal di browser (tanpa
backend, tanpa database), dan hasilnya bisa diekspor ke Excel (.xlsx) atau CSV.

Versi ini adalah kelanjutan dari versi satu file HTML (`keuangan-bisnis-pribadi.html`) dengan stack
Next.js + React + Tailwind CSS, dan sudah disiapkan supaya bisa dipasang **online** sebagai situs statis
di GitHub Pages.

## Fitur

- **Dua buku dalam satu aplikasi:** Bisnis dan Pribadi, plus **total gabungan**.
- **CRUD transaksi:** tambah, ubah, hapus. Isi: buku, tipe (masuk/keluar), tanggal, jumlah, kategori, catatan.
- **Saldo otomatis:** total masuk, total keluar, dan saldo per buku + total gabungan.
- **Filter & pencarian:** per buku, per tipe, per bulan, dan kata kunci kategori/catatan.
- **Ekspor per buku:** pilih **Keduanya**, **Bisnis**, atau **Pribadi**. Excel untuk "Keduanya" menghasilkan sheet `Transaksi` + `Bisnis` + `Pribadi` + `Ringkasan` + `Per Kategori`; pilihan satu buku menghasilkan 3 sheet yang sudah difilter.
- **Ekspor CSV (cadangan):** satu file dengan kolom `Buku`, pemisah titik-koma (`;`) supaya rapi dibuka di Excel berbahasa Indonesia.
- **Nama berkas ikut pilihan:** `keuangan-gabungan-2026-12-10.xlsx`, `keuangan-bisnis-2026-12-10.xlsx`, `keuangan-pribadi-2026-12-10.csv`. Cadangan `.json` selalu memuat kedua buku (dipakai untuk pemulihan penuh).
- **Contoh data sekali klik** untuk uji coba, dan tombol hapus semua data.

Semua teks antarmuka memakai bahasa Indonesia.

## Prasyarat

- **Node.js 20.9 atau lebih baru** (disarankan Node 22/24) dan npm.
- Browser modern (Chrome, Edge, Safari, Firefox).

## Cara menjalankan di komputer sendiri

```bash
# 1. masuk ke folder proyek
cd web-app-keuangan

# 2. pasang dependensi
npm install

# 3. mode pengembangan
npm run dev
# buka http://localhost:3000
```

Coba versi statis hasil build (inilah yang dipasang di GitHub Pages):

```bash
npm run build     # hasilnya di folder out/
npm run preview   # menyajikan folder out/ di http://localhost:3000
```

Pemeriksaan tipe (opsional):

```bash
npm run typecheck
```

> Catatan: mulai versi ini proyek memakai `output: "export"`, jadi **tidak ada** `npm start`
> (tidak ada server Next.js). Halaman yang dipakai adalah isi folder `out/`.

## Cara memasang online (GitHub Pages)

Panduan langkahnya ada di **`panduan-deploy-github-pages.md`** (satu folder dengan README ini).
Ringkasnya:

1. Semua berkas proyek di-push ke repo GitHub.
2. Workflow `.github/workflows/deploy.yml` otomatis build + menerbitkan situs setiap kali ada push ke `main`.
3. Di repo: **Settings → Pages → Source: GitHub Actions**.

`basePath` tidak perlu diubah manual: workflow mengambil nama repo dari `GITHUB_REPOSITORY` dan
menyetel `NEXT_PUBLIC_BASE_PATH=/<nama-repo>` sebelum build. Kalau dijalankan di komputer sendiri
(variabel itu kosong), aplikasi jalan di akar situs.

## Cara memakai

1. **Tambah transaksi:** pilih **Buku** (Bisnis/Pribadi), pilih **Tipe** (Masuk/Keluar), isi tanggal,
   jumlah (angka saja), kategori (bisa pilih dari daftar atau ketik sendiri), lalu catatan opsional.
   Tekan **Tambah**.
2. **Ubah transaksi:** tekan **Ubah** di baris tabel, form ikut terisi, lalu tekan **Simpan Perubahan**.
3. **Hapus transaksi:** tekan **Hapus** di baris tabel, lalu konfirmasi.
4. **Saring daftar:** pakai tombol buku, pilihan tipe, pilihan bulan, dan kotak pencarian di atas tabel.
5. **Saldo** di bagian atas selalu dihitung ulang otomatis dari seluruh data.

## Cara ekspor

Ada di panel **Ekspor & Data** (kiri bawah):

- **Pilih buku yang diekspor:** tombol **Keduanya**, **Bisnis**, atau **Pribadi**. Pilihan ini menentukan isi berkas dan nama berkasnya.
- **Ekspor Excel (.xlsx)**
  - Pilihan **Keduanya** -> satu file, lima sheet: `Transaksi` (gabungan, ada kolom `Buku`), `Bisnis`, `Pribadi`, `Ringkasan`, `Per Kategori`.
  - Pilihan **Bisnis** atau **Pribadi** -> satu file, tiga sheet: `Transaksi` (hanya buku itu), `Ringkasan` (hanya baris buku itu, tanpa baris Total Gabungan), `Per Kategori` (hanya kategori buku itu).
  - Kolom jumlah berupa angka dengan format `Rp`.
- **Ekspor CSV (cadangan):** satu file berisi kolom `Buku`, sudah difilter sesuai pilihan, pemisah `;`, ada BOM UTF-8.
  Kalau Excel malah menaruh semua isi di satu kolom, gunakan **Data > From Text/CSV** lalu pilih pemisah titik-koma.
- **Cadangan .json (semua buku):** selalu memuat kedua buku, karena berkas ini dipakai untuk mengganti seluruh data saat dipulihkan. Untuk berkas per buku, pakai Excel atau CSV.
- Centang **"Hanya ekspor yang sedang tampil di daftar"** kalau ingin mengekspor hasil filter saja; hasilnya lalu disaring lagi sesuai pilihan buku. Kalau kombinasi filter + pilihan buku tidak menghasilkan data, tombol ekspor dimatikan dan muncul penjelasan.
- Nama berkas otomatis memakai tanggal hari ini, mis. `keuangan-gabungan-2026-12-10.xlsx` atau `keuangan-pribadi-2026-12-10.csv`.
- Berkas masuk ke folder **Unduhan** (Downloads) browser.

## Penyimpanan data

- Data disimpan di **localStorage** browser dengan kunci `keuangan-bisnis-pribadi:v1`.
- Data **tidak dikirim ke server mana pun** dan hanya ada di browser tempat pencatatan dilakukan.
- **Penting untuk versi online:** data terikat pada alamat situs. Data yang dicatat di
  `https://<pengguna>.github.io/<nama-repo>/` terpisah dari data di `http://localhost:3000`.
  Jadi biasakan **ekspor berkala** sebagai cadangan, apalagi sebelum mengganti browser atau menghapus data situs.
- Membersihkan data situs / memakai mode privat dapat menghapus catatan.
- Lapisan penyimpanan sudah berbentuk async (`lib/storage/localStore.ts`), jadi mudah dipindah ke
  IndexedDB nanti tanpa mengubah komponen UI.

## Struktur folder

```
web-app-keuangan/
├── app/
│   ├── globals.css        # Tailwind + gaya dasar
│   ├── icon.svg           # ikon tab browser (favicon)
│   ├── layout.tsx         # layout & metadata (lang="id")
│   └── page.tsx           # halaman utama
├── components/
│   ├── FinanceApp.tsx         # penyusun halaman + filter
│   ├── BalanceCards.tsx       # saldo per buku & total gabungan
│   ├── TransactionForm.tsx    # form tambah/ubah
│   ├── TransactionList.tsx    # tabel transaksi + aksi
│   └── ExportPanel.tsx        # ekspor Excel/CSV & kelola data
├── lib/
│   ├── types.ts               # model data (buku, tipe, transaksi)
│   ├── categories.ts          # kategori bawaan per buku
│   ├── format.ts              # format Rupiah & tanggal Indonesia
│   ├── summary.ts             # ringkasan saldo, filter, pengurutan
│   ├── sample-data.ts         # contoh data sekali klik
│   ├── storage/localStore.ts  # lapisan penyimpanan lokal
│   ├── store/useTransactions.ts # hook data untuk UI
│   └── export/exporters.ts    # ekspor .xlsx & CSV (di sisi klien)
├── .github/workflows/deploy.yml  # deploy otomatis ke GitHub Pages
├── panduan-deploy-github-pages.md
├── next.config.mjs
├── postcss.config.mjs
├── tsconfig.json
└── package.json
```

## Stack & keputusan

- **Next.js 16 (App Router) + React 19 + TypeScript**
- **Tailwind CSS 4**
- **SheetJS (`xlsx`)** untuk ekspor Excel, `Blob` + `URL.createObjectURL` untuk CSV
- **local-first:** tanpa backend, tanpa PostgreSQL. PostgreSQL/sinkronisasi ditunda sampai benar-benar
  dibutuhkan (mis. akses dari beberapa perangkat).
- **Static export (`output: "export"`)** supaya bisa dipasang di hosting statis seperti GitHub Pages.

## Langkah lanjutan yang mungkin

1. Pindah penyimpanan dari localStorage ke IndexedDB (berkas `lib/storage/localStore.ts` saja).
2. Impor kembali dari CSV/Excel.
3. Laporan bulanan (grafik arus kas per kategori).

## Catatan verifikasi

- `npm install` berhasil, `npx tsc --noEmit` tanpa error, dan `npm run build` sukses (Next.js 16.5.1).
- Build statis diuji dua kali: tanpa `basePath` (seperti di komputer sendiri) dan dengan
  `NEXT_PUBLIC_BASE_PATH=/web-app-keuangan` (seperti di GitHub Pages), keduanya bersih tanpa error.
- Halaman hasil build diuji di browser sungguhan (situs disajikan statis dari folder `out/`):
  isi contoh data, tambah transaksi lewat form, saldo terhitung (Bisnis Rp 6.600.000, Pribadi
  Rp 5.130.000, Total Rp 11.730.000), data bertahan setelah halaman dimuat ulang, ekspor .xlsx
  (3 sheet: Transaksi, Ringkasan, Per Kategori) dan CSV berhasil terunduh, tanpa error di konsol.

## Passcode & tampilan baru (10 Desember 2026)

- **Auth passcode lokal:** saat pertama dibuka, aplikasi meminta passcode 6-12 angka. Passcode tidak
  pernah disimpan, yang tersimpan hanya verifier (turunan PBKDF2-SHA256 + salt) di
  `keuangan-bisnis-pribadi:auth:v1`. Sesi hanya di memori, jadi muat ulang halaman = terkunci lagi.
- **Data terenkripsi (AES-GCM 256)** begitu passcode aktif. Data lama berbentuk array polos ikut
  dimigrasi otomatis saat unlock, jadi catatan lama tidak hilang.
- **Bisa dipakai tanpa passcode** (tombol "Lewati dulu"), dan passcode bisa dinyalakan kapan saja
  dari panel **Keamanan**.
- **Tampilan baru:** hero saldo dengan buffer bar status arus, kartu per buku, dua mode daftar
  (garis waktu dengan pratinjau, dan tabel), notifikasi gaya pill melayang, tema terang/gelap.
- Rinciannya ada di **`CATATAN-AUTH-DAN-UI.md`**.
