"use client";

import { useEffect, useState } from "react";
import { bacaTemaTersimpan, simpanTema } from "@/lib/auth/authStore";

export default function ThemeToggle() {
  const [gelap, setGelap] = useState(false);

  useEffect(() => {
    const tersimpan = bacaTemaTersimpan();
    const gelapSekarang = tersimpan
      ? tersimpan === "gelap"
      : document.documentElement.dataset.theme === "dark";
    setGelap(gelapSekarang);
  }, []);

  function alihkan() {
    const berikutnya = !gelap;
    setGelap(berikutnya);
    document.documentElement.dataset.theme = berikutnya ? "dark" : "light";
    simpanTema(berikutnya ? "gelap" : "terang");
  }

  return (
    <button
      type="button"
      onClick={alihkan}
      className="tombol-halus"
      aria-label={gelap ? "Ganti ke tema terang" : "Ganti ke tema gelap"}
      title={gelap ? "Tema terang" : "Tema gelap"}
    >
      <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
        {gelap ? (
          <>
            <circle cx="10" cy="10" r="3.6" />
            <path d="M10 2.6v1.8M10 15.6v1.8M2.6 10h1.8M15.6 10h1.8M4.8 4.8l1.3 1.3M13.9 13.9l1.3 1.3M15.2 4.8l-1.3 1.3M6.1 13.9l-1.3 1.3" />
          </>
        ) : (
          <path d="M15.4 12.6A6.2 6.2 0 017.4 4.6a6.4 6.4 0 108 8z" />
        )}
      </svg>
      <span>{gelap ? "Terang" : "Gelap"}</span>
    </button>
  );
}
