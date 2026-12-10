# Panduan Deploy: Web App Keuangan di GitHub Pages

App keuangan (bisnis & pribadi) ini adalah situs **statis**: semua data tersimpan di browser
(localStorage), tidak ada backend. Karena itu ia dipasang online gratis lewat **GitHub Pages**.

- **Nama repo:** `web-app-keuangan`
- **Akun GitHub:** `timmywippy`
- **Alamat situs:** `https://timmywippy.github.io/web-app-keuangan/`
- **Repo:** `https://github.com/timmywippy/web-app-keuangan` (publik)

## Status saat ini (9 Desember 2026)

Situsnya **sudah live** dan sudah diuji langsung dari internet: halaman terbuka, saldo terhitung,
tombol "Isi contoh data" dan "Ekspor Excel (.xlsx)" berfungsi, dan tidak ada aset yang gagal dimuat.

Pengaturan yang sudah beres (tidak perlu diulang):

| Hal | Nilai |
| --- | --- |
| Repo | `https://github.com/timmywippy/web-app-keuangan` (publik) |
| Sumber deploy | `.github/workflows/deploy.yml` (GitHub Actions) |
| Settings → Pages → Source | **GitHub Actions** (sudah diset) |
| Cara update | `git push` ke branch `main`, deploy jalan otomatis |
| Waktu deploy | ± 1 menit setelah push |

Jadi **satu-satunya rutinitas yang perlu kamu lakukan ke depan adalah push** kalau ada perubahan.
Langkah "deploy pertama kali" di bawah hanya sebagai catatan/sejarah, bukan hal yang harus dilakukan lagi.

## Cara update di kemudian hari (yang utama)

Sekali saja di komputer: ambil salinan repo-nya.

```bash
git clone https://github.com/timmywippy/web-app-keuangan.git
cd web-app-keuangan
npm install
```

Setiap kali ingin mengubah sesuatu:

```bash
# 1. ubah berkas sesuai kebutuhan, lalu uji dulu di komputer sendiri
npm run build
npm run preview        # buka http://localhost:3000

# 2. kirim perubahannya
git add .
git commit -m "Perbarui tampilan/ fitur"
git push
```

Setelah `git push`:

- Workflow otomatis build ulang dan menerbitkan versi baru (± 1 menit). Tidak perlu membuka GitHub.
- Ingin memastikan deploy-nya sukses? Buka tab **Actions** di repo; keduanya harus hijau
  (**Build statis** dan **Terbitkan**). Bisa juga lihat status lewat `gh run list`.
- Kalau workflow tidak jalan otomatis, buka **Actions → Deploy ke GitHub Pages → Run workflow**
  (tombol *Run workflow* dari branch `main`).
- Perubahan kecil (mis. ganti teks) juga bisa langsung dilakukan di editor web GitHub: buka berkasnya,
  tekan ikon pensil, simpan sebagai commit ke `main`. Deploy tetap jalan otomatis.

## Deploy pertama kali (catatan, sudah dilakukan)

Dokumentasi ini disimpan supaya kalau nanti mau memasang app serupa di repo lain, langkahnya jelas.

1. **Buat repo kosong di GitHub**
   - Buka `https://github.com/new`.
   - Repository name: `web-app-keuangan`, centang **Public** (Pages gratis hanya jalan di repo publik).
   - **Jangan** centang "Add a README file" — repo harus kosong supaya push pertama tidak bentrok.

2. **Kirim berkas proyek dari komputer**
   ```bash
   cd web-app-keuangan
   git init -b main
   git add .
   git commit -m "Versi awal app keuangan + deploy GitHub Pages"
   git remote add origin https://github.com/timmywippy/web-app-keuangan.git
   git push -u origin main
   ```
   (Kalau pakai GitHub CLI: `gh repo create web-app-keuangan --public --source=. --push`.)

3. **Aktifkan GitHub Pages sekali saja**
   - Buka repo → **Settings** → **Pages**.
   - Pada **Source**, pilih **GitHub Actions** (bukan "Deploy from a branch").
   - Simpan. Setelah itu setiap push ke `main` akan otomatis menerbitkan situs.

4. **Tunggu deploy pertama**
   - Tab **Actions**: workflow "Deploy ke GitHub Pages" jalan ± 1 menit. Tanda berhasil: job
     **Build statis** dan **Terbitkan** keduanya hijau.
   - Buka `https://timmywippy.github.io/web-app-keuangan/` (bisa perlu sekali refresh di menit pertama).
   - Kalau belum ada data, tekan **"Isi contoh data"** di panel **Ekspor & Data** untuk memastikan
     app jalan, lalu **"Hapus semua data"** kalau mau mulai dari kosong.

## Kenapa basePath tidak perlu diubah manual

GitHub Pages melayani situs proyek dari `/<nama-repo>`. Workflow mengambil nama repo dari variabel
`GITHUB_REPOSITORY` lalu menyetel `NEXT_PUBLIC_BASE_PATH=/<nama-repo>` sebelum build, jadi:

- **di GitHub Pages** → aset dan halaman otomatis memakai prefix `/web-app-keuangan`;
- **di komputer sendiri** (`npm run dev` / `npm run preview`) → variabel itu kosong, situs jalan di akar (`/`).

Artinya: kalau nanti repo diganti nama, kamu tidak perlu mengubah `next.config.mjs`. Cukup ubah nama
repo di GitHub, dan alamat situsnya ikut berubah menjadi `https://timmywippy.github.io/<nama-baru>/`.

## Hal penting soal data

- Data disimpan **di browser**, bukan di server: tiap perangkat/browser punya catatannya sendiri.
- Data terikat pada alamat situs. Catatan di `https://timmywippy.github.io/web-app-keuangan/`
  **terpisah** dari catatan di `http://localhost:3000`. Jadi pindah ke versi online = mulai dari kosong
  (pakai **Isi contoh data** atau isi ulang manual).
- Menghapus "data situs" di browser, memakai mode privat/incognito, atau mengganti browser akan
  menghilangkan catatan. **Biasakan ekspor .xlsx berkala** dari panel **Ekspor & Data** sebagai cadangan.
- Sebelum uji coba di HP, ingat data contoh di bawah ini bukan data asli: tekan **"Hapus semua data"**
  dulu kalau sudah selesai menguji.
- Kalau nanti ingin catatan yang sama bisa dibuka dari HP dan laptop sekaligus, opsi lanjutannya adalah
  pindah ke IndexedDB + sinkronisasi, atau menambah backend (mis. Supabase/PostgreSQL). Belum perlu
  selama pencatatan cukup dari satu perangkat.

## Kalau ada masalah

- **Halaman tampil 404 / "There isn't a GitHub Pages site here"**
  → Pastikan **Settings → Pages → Source = GitHub Actions** dan workflow sudah hijau. URL harus diakhiri
  `/web-app-keuangan/` (bukan `/web-app-keuangan` tanpa garis miring).
- **Halaman terbuka tapi tampilannya polos / tanpa gaya**
  → Biasanya aset gagal dimuat karena basePath tidak sesuai: cek nama repo di GitHub sama dengan yang
  dipakai workflow (`NEXT_PUBLIC_BASE_PATH` diisi otomatis, jadi biasanya karena repo diganti nama
  tanpa menjalankan ulang workflow).
- **Workflow gagal di langkah `npm ci`**
  → File `package-lock.json` belum ikut ter-commit. Jalankan `git add package-lock.json` lalu push.
- **Workflow gagal di langkah build**
  → Buka log job **Build statis**, biasanya masalah TypeScript. Di komputer sendiri jalankan
  `npm run typecheck` dan `npm run build` dulu sampai bersih, baru push.
- **Perubahan tidak muncul di situs**
  → Cek tab **Actions** dulu (mungkin masih berjalan), lalu refresh dengan `Ctrl/Cmd + Shift + R`.
  Halaman disimpan sementara sekitar 10 menit oleh GitHub.
- **Data hilang setelah deploy baru**
  → Deploy tidak menghapus data (data ada di browser, bukan di server). Yang menghapus data adalah
  membersihkan data situs di browser. Pastikan selalu punya hasil ekspor .xlsx terakhir.

## Hasil pengujian (9 Desember 2026)

- `npm install` bersih, `npx tsc --noEmit` tanpa error, build statis sukses dengan dan tanpa `basePath`.
- Halaman hasil build diuji di browser sungguhan untuk dua mode (akar situs dan `/web-app-keuangan/`):
  isi contoh data, saldo benar (Bisnis Rp 6.600.000, Pribadi Rp 5.130.000, Total Rp 11.730.000),
  tambah transaksi lewat form, data bertahan setelah halaman dimuat ulang, ekspor .xlsx (3 sheet:
  Transaksi, Ringkasan, Per Kategori) dan CSV terunduh, tanpa error di konsol.
- Situs live di GitHub Pages diuji lagi dari internet: halaman 200, semua aset `_next/static/*` 200,
  dua kali deploy otomatis hijau, tanpa permintaan gagal.
