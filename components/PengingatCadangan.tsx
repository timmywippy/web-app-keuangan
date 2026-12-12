"use client";

import type { InfoPengingat } from "@/lib/cadangan/pengingat";

/**
 * Pengingat lembut untuk mengekspor cadangan `.json` berkala.
 *
 * Sengaja bukan dialog dan bukan gerbang: tampil sebagai kartu tipis di atas daftar, bisa
 * ditunda ("Nanti saja") atau langsung diekspor, dan tidak menghalangi pekerjaan utama.
 */
export default function PengingatCadangan({
  info,
  sibuk = false,
  onEkspor,
  onTunda,
}: {
  info: InfoPengingat;
  sibuk?: boolean;
  onEkspor: () => void;
  onTunda: () => void;
}) {
  const nada = info.terlambat
    ? { background: "var(--waspada-lembut)", color: "var(--waspada)" }
    : { background: "var(--brand-lembut, var(--surface-2))", color: "var(--brand)" };

  return (
    <section className="kartu flex flex-wrap items-start justify-between gap-3 px-3.5 py-3 text-xs">
      <div className="flex min-w-[15rem] flex-1 items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg" style={nada}>
          <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 3v9" />
            <path d="M6.5 8.5L10 12l3.5-3.5" />
            <path d="M4 15.5h12" />
          </svg>
        </span>
        <div>
          <p className="font-semibold">{info.judul}</p>
          <p className="mt-0.5 teks-lembut">{info.pesan}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="tombol-garis" disabled={sibuk} onClick={onEkspor}>
          {sibuk ? "Menyiapkan…" : "Ekspor cadangan .json"}
        </button>
        <button type="button" className="tombol-halus" onClick={onTunda}>
          Nanti saja
        </button>
      </div>
    </section>
  );
}
