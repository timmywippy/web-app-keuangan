/** @type {import('next').NextConfig} */
// Konfigurasi untuk GitHub Pages: situs statis (tanpa server Next.js).
//
// - output: "export"  -> hasil build ada di folder `out/` (HTML/CSS/JS biasa).
// - basePath/assetPrefix mengambil nilai dari NEXT_PUBLIC_BASE_PATH, mis.
//   "/web-app-keuangan" saat dipasang di https://<user>.github.io/<repo>.
//   Kalau variabelnya kosong (mis. saat dijalankan di komputer sendiri),
//   nilainya "" dan aplikasi tetap jalan seperti biasa di akar situs.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig = {
  reactStrictMode: true,
  output: "export",
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
};

export default nextConfig;
