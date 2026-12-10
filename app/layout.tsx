import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Keuangan Bisnis & Pribadi",
  description:
    "Catat keuangan bisnis dan pribadi dalam satu tempat. Dikunci passcode, data terenkripsi dan tersimpan lokal di browser, bisa diekspor ke Excel.",
  applicationName: "Keuangan Bisnis & Pribadi",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0b0f" },
  ],
};

/**
 * Tema dipasang sebelum halaman digambar supaya tidak berkedip (flash).
 * Pilihan disimpan di localStorage; kalau belum ada, ikut preferensi sistem.
 */
const SKRIP_TEMA = `(function(){
  try {
    var simpan = localStorage.getItem("keuangan-bisnis-pribadi:tema");
    var gelap = simpan ? simpan === "gelap"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.setAttribute("data-theme", gelap ? "dark" : "light");
  } catch (e) {
    document.documentElement.setAttribute("data-theme", "light");
  }
})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" data-theme="light">
      <head>
        <script dangerouslySetInnerHTML={{ __html: SKRIP_TEMA }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
