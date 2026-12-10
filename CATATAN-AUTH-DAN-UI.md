# Catatan Auth & UI/UX — Web App Keuangan (Bisnis & Pribadi)

Tanggal: 10 Desember 2026. Situs: https://timmywippy.github.io/web-app-keuangan/ (repo `timmywippy/web-app-keuangan`, branch `main`, deploy otomatis lewat GitHub Actions).

## 1. Cara kerja auth (tanpa backend, tetap statis)

Karena aplikasi ini static export di GitHub Pages dan datanya local-first di browser, auth dibuat sebagai **gerbang passcode lokal**, bukan login cloud:

- **Sekali setup.** Saat pertama dibuka, aplikasi meminta passcode 6–12 angka (boleh sekalian isi petunjuk dan pilihan kunci otomatis 1/5/15/30 menit). Ada tombol "Lewati dulu, lanjut tanpa passcode" supaya data lama tetap bisa dibuka tanpa dipaksa.
- **Yang disimpan lokal** (`keuangan-bisnis-pribadi:auth:v1`): salt acak, jumlah iterasi, **verifier** (SHA-256 dari kunci turunan), panjang passcode, petunjuk, auto-lock. Passcode aslinya **tidak pernah disimpan**.
- **Kunci diturunkan** dengan PBKDF2-SHA256 (210.000 iterasi, salt 16 byte) → kunci AES-GCM 256-bit. Verifikasi passcode membandingkan verifier dengan perbandingan waktu tetap.
- **Data ikut dienkripsi.** Begitu passcode aktif, seluruh catatan ditulis ke `keuangan-bisnis-pribadi:v1` sebagai amplop `{v:2, enc:"AES-GCM", iv, ct}`. Data lama berbentuk array polos **dimigrasi otomatis** (dienkripsi saat unlock/aktivasi), jadi tidak ada data yang hilang.
- **Sesi hanya di memori.** Kunci hidup di React state; muat ulang halaman = terkunci lagi. Ada auto-lock saat idle dan tombol "Kunci sekarang".
- **Kalau lupa passcode**, data tidak bisa dibuka (memang begitu enkripsi). Jalur amannya: pulihkan dari **cadangan .json** atau reset. Kalau file pengaturan auth hilang sementara data masih terenkripsi, aplikasi masuk **mode pemulihan** (bukan layar kunci tanpa jalan keluar).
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
- Ekspor tidak berubah: Excel `.xlsx` (3 lembar), CSV titik-koma, plus **cadangan .json** dan pemulihan dari `.json`.
- Berkas baru utama: `lib/auth/{crypto,authStore,AuthContext}`, `lib/storage/localStore.ts` (sadar-enkripsi), `lib/store/useTransactions.ts`, `lib/ui/toast.tsx`, `lib/buffer.ts`, dan komponen `AuthGate`, `LockScreen`, `KeamananPanel`, `HeroSaldo`, `BalanceCards`, `BufferBar`, `TransactionTimeline`, `TransactionTable`, `ExportPanel`, `ThemeToggle`, `FinanceApp`.
- Kunci penyimpanan tetap sama (`keuangan-bisnis-pribadi:v1`), jadi data pengguna lama langsung terbaca.

## 4. Hasil pengujian

- `tsc --noEmit`: bersih. `next build`: sukses (static export, 4 halaman).
- Diuji otomatis di Chromium headless lewat Chrome DevTools Protocol: **35/35** pemeriksaan alur utama lulus (setup passcode, tambah/ubah/hapus, filter buku/tipe/bulan/pencarian, ubah tampilan garis waktu ↔ tabel, saldo, ekspor .xlsx/CSV/.json, kunci & buka, passcode salah ditolak, reload tetap terkunci, ganti passcode, tanpa error konsol/exception).
- Uji migrasi & pemulihan: **12/12** lulus (data array polos lama terbaca, dimigrasi jadi terenkripsi, teks asli hilang dari localStorage, skenario pengaturan auth hilang → mode pemulihan, reset).

## 5. Cara update berikutnya

1. Ubah kode di repo `web-app-keuangan` (folder root proyek). Jangan commit `node_modules/`, `.next/`, `out/`.
2. Kalau ada perubahan yang butuh basePath: build lokal dengan `NEXT_PUBLIC_BASE_PATH=/web-app-keuangan npm run build` untuk cek, tapi deploy tetap dijalankan Actions.
3. `git add -A && git commit -m "..." && git push origin main` (atau unggah langsung ke branch `main` lewat API GitHub).
4. Tunggu ±1 menit, GitHub Actions menjalankan `npm ci && npm run build` dengan `NEXT_PUBLIC_BASE_PATH=/web-app-keuangan` lalu mem-publish ke Pages. Cek https://timmywippy.github.io/web-app-keuangan/ — kalau masih versi lama, buka dengan `?v=2` atau hard refresh (aspek cache).
5. Catatan penting: data pengguna terikat pada **alamat situs** (localStorage per-origin). Pindah domain berarti perlu ekspor/impor cadangan `.json`.
