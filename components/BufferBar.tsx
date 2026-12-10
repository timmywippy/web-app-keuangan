"use client";

import { statusBuffer } from "@/lib/buffer";

interface Props {
  masuk: number;
  keluar: number;
  /** Tampilkan keterangan kecil di bawah bar. */
  keterangan?: boolean;
}

export default function BufferBar({ masuk, keluar, keterangan = false }: Props) {
  const status = statusBuffer(masuk, keluar);
  const skala = Math.max(1, Math.min(status.persen, 3));
  const lebarIsi = status.persen > 0 ? (Math.min(status.persen, 3) / skala) * 100 : 0;
  const posPemasukan = (1 / skala) * 100;

  return (
    <div>
      <div className="flex items-center gap-3">
        <div
          className="relative h-2.5 flex-1 overflow-hidden rounded-full"
          style={{ background: "var(--surface-3)" }}
          role="img"
          aria-label={`Pemakaian ${Math.round(status.persen * 100)} persen dari pemasukan (${status.label})`}
        >
          {status.persen > 0 ? (
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-500 ease-out"
              style={{
                width: `${lebarIsi}%`,
                background: `linear-gradient(90deg, ${status.warna}80, ${status.warna})`,
              }}
            />
          ) : null}
          {status.persen > 0 && skala > 1 ? (
            <span
              className="absolute inset-y-0 w-px"
              style={{ left: `calc(${posPemasukan}% - 1px)`, background: "var(--surface)", opacity: 0.85 }}
            />
          ) : null}
        </div>
        <span
          className="pil shrink-0"
          style={{
            background: `color-mix(in srgb, ${status.warna} 15%, transparent)`,
            color: status.warna,
          }}
        >
          {status.label}
        </span>
      </div>
      {keterangan ? <p className="mt-1.5 text-[11px] teks-muted">{status.keterangan}</p> : null}
    </div>
  );
}
