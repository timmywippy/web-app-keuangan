import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Keuangan Bisnis & Pribadi",
  description:
    "Catat keuangan bisnis dan pribadi dalam satu tempat. Data tersimpan lokal di browser, bisa diekspor ke Excel.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
