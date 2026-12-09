# Panduan Deploy: Web App Keuangan di GitHub Pages

App keuangan (bisnis & pribadi) ini adalah situs **statis**: semua data tersimpan di browser
(localStorage), tidak ada backend. Karena itu ia bisa dibuka online gratis lewat **GitHub Pages**.

Panduan ini memakai:
- **Nama repo:** `web-app-keuangan` (kalau kamu mengganti namanya, cukup ganti semua tulisan
  `web-app-keuangan` di panduan ini dengan nama baru — tidak ada bagian lain yang perlu diubah).
- **Akun GitHub:** `timmywippy`
- **Alamat situs:** `https://timmywippy.github.io/web-app-keuangan/`

## Ringkasan singkat

| Hal | Nilai |
| --- | --- |
| Alamat situs | `https://timmywippy.github.io/web-app-keuangan/` |
| Repo | `https://github.com/timmywippy/web-app-keuangan` |
| Sumber deploy | `.github/workflows/deploy.yml` (GitHub Actions) |
| Cara update | `git push` ke branch `main`, sisanya otomatis |
| Waktu deploy | sekitar 1-2 menit setelah push |

## Deploy pertama kali (sekali saja)

Kalau repo-nya sudah ada dan sudah diisi berkas proyek, langsung lompat ke langkah **3**.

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
   - Buka tab **Actions** di repo. Workflow "Deploy ke GitHub Pages" akan jalan ± 1-2 menit.
   - Tanda berhasil: job **Build statis** dan **Terbitkan** keduanya hijau.
   - Buka `https://timmywippy.github.io/web-app-keuangan/` (bisa perlu sekali refresh di menit pertama).
   - Tips: kalau belum ada data, tekan **"Isi contoh data"** di panel **Ekspor & Data** untuk memastikan
     app jalan, lalu **"Hapus semua data"** kalau mau mulai dari kosong.

## Cara update di kemudian hari

```bash
# 1. ubah berkas sesuai kebutuhan, lalu cek dulu di komputer sendiri
npm run build
npm run preview        # buka http://localhost:3000

# 2. kirim perubahannya
git add .
git commit -m "Perbarui tampilan/ fitur"
git push
```

Setelah `git push`:

- Workflow otomatis build ulang dan menerbitkan versi baru (± 1-2 menit).
- Tidak perlu buka GitHub; cukup lihat tab **Actions** kalau ingin memastikan deploy-nya sukses.
- Kalau workflow tidak jalan otomatis, buka **Actions → Deploy ke GitHub Pages → Run workflow**
  (tombol *Run workflow* dari branch `main`).

Kalau hanya ingin memperbarui tanpa mengubah kode, tidak ada hal lain yang perlu dilakukan.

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
- **Data hilang setelah deploy baru**
  → Deploy tidak menghapus data (data ada di browser, bukan di server). Yang menghapus data adalah
  membersihkan data situs di browser. Pastikan selalu punya hasil ekspor .xlsx terakhir.
