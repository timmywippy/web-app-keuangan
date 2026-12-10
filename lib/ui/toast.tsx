"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

/**
 * "Pulau" notifikasi gaya dynamic island (pola dari recent.design):
 * satu pil kecil di tengah atas layar yang muncul sebentar untuk mengonfirmasi
 * aksi, ditemani grafik batang mini warna-warni (micro data-viz).
 */

export type Nada = "sukses" | "info" | "peringatan" | "bahaya";

export interface OpsiPesan {
  nada?: Nada;
  detail?: string;
  /** Angka untuk grafik batang mini. */
  spark?: number[];
}

interface CatatanPesan {
  id: number;
  teks: string;
  nada: Nada;
  detail?: string;
  spark?: number[];
}

interface NilaiToast {
  pesan: (teks: string, opsi?: OpsiPesan) => void;
}

const KonteksToast = createContext<NilaiToast | null>(null);

const WARNA_NADA: Record<Nada, string> = {
  sukses: "#10b981",
  info: "#6d68ff",
  peringatan: "#f5a524",
  bahaya: "#f04438",
};

const DURASI: Record<Nada, number> = {
  sukses: 2800,
  info: 3200,
  peringatan: 4200,
  bahaya: 5200,
};

function Ikon({ nada }: { nada: Nada }) {
  const jalur: Record<Nada, ReactNode> = {
    sukses: <path d="M5 10.5l3.2 3.2L15 7" />,
    info: (
      <>
        <path d="M10 9v5" />
        <circle cx="10" cy="6.4" r="0.9" fill="currentColor" stroke="none" />
      </>
    ),
    peringatan: (
      <>
        <path d="M10 6.5v4.2" />
        <circle cx="10" cy="13.6" r="0.9" fill="currentColor" stroke="none" />
      </>
    ),
    bahaya: (
      <>
        <path d="M6.5 6.5l7 7M13.5 6.5l-7 7" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 20 20"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      aria-hidden="true"
    >
      {jalur[nada]}
    </svg>
  );
}

function Spark({ nilai, warna }: { nilai: number[]; warna: string }) {
  const potong = nilai.slice(-12);
  const maks = Math.max(...potong.map((angka) => Math.abs(angka)), 1);
  return (
    <span className="flex h-4 items-end gap-[2px]" aria-hidden="true">
      {potong.map((angka, indeks) => (
        <span
          key={indeks}
          className="w-[3px] rounded-full"
          style={{
            height: `${Math.max(3, (Math.abs(angka) / maks) * 16)}px`,
            background: warna,
            opacity: 0.55 + (indeks / Math.max(potong.length - 1, 1)) * 0.45,
          }}
        />
      ))}
    </span>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [daftar, setDaftar] = useState<CatatanPesan[]>([]);
  const berikutnya = useRef(1);

  const pesan = useCallback((teks: string, opsi: OpsiPesan = {}) => {
    const nada: Nada = opsi.nada ?? "sukses";
    const id = berikutnya.current;
    berikutnya.current += 1;
    const catatan: CatatanPesan = { id, teks, nada, detail: opsi.detail, spark: opsi.spark };
    setDaftar((sebelum) => [...sebelum.slice(-2), catatan]);
    window.setTimeout(() => {
      setDaftar((sebelum) => sebelum.filter((item) => item.id !== id));
    }, DURASI[nada]);
  }, []);

  const nilai = useMemo<NilaiToast>(() => ({ pesan }), [pesan]);

  return (
    <KonteksToast.Provider value={nilai}>
      {children}
      <div
        className="pointer-events-none fixed left-1/2 top-3 z-50 flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col items-center gap-2"
        role="status"
        aria-live="polite"
      >
        {daftar.map((item) => {
          const warna = WARNA_NADA[item.nada];
          return (
            <div
              key={item.id}
              className="animasi-pulau flex max-w-full items-center gap-2.5 rounded-full border border-white/10 bg-[#12141a]/95 px-3 py-1.5 text-white shadow-[0_10px_30px_-10px_rgba(0,0,0,0.55)] backdrop-blur"
            >
              <span
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                style={{ background: warna }}
              >
                <Ikon nada={item.nada} />
              </span>
              <span className="min-w-0 flex-1 truncate text-xs font-semibold">{item.teks}</span>
              {item.detail ? (
                <span className="angka shrink-0 text-xs text-white/70">{item.detail}</span>
              ) : null}
              {item.spark && item.spark.length > 0 ? (
                <Spark nilai={item.spark} warna={warna} />
              ) : null}
            </div>
          );
        })}
      </div>
    </KonteksToast.Provider>
  );
}

export function useToast(): NilaiToast {
  const nilai = useContext(KonteksToast);
  if (!nilai) throw new Error("useToast harus dipakai di dalam ToastProvider.");
  return nilai;
}
