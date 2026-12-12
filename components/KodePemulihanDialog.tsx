"use client";

import { useState } from "react";
import { kodeTerbaca } from "@/lib/auth/kodePemulihan";

/**
 * Tampilan sekali-pakai kode pemulihan.
 *
 * Kode pemulihan hanya muncul di sini, sekali, tepat setelah dibuat (saat passcode pertama
 * dipasang, saat passcode diganti, atau saat membuat kode baru dari panel Keamanan).
 * Aplikasi menyimpan verifiernya saja, jadi kode tidak bisa ditampilkan ulang setelah ini.
 */
export default function KodePemulihanDialog({
  kode,
  onSelesai,
}: {
  kode: string;
  onSelesai: () => void;
}) {
  const [tersalin, setTersalin] = useState(false);
  const [gagalSalin, setGagalSalin] = useState(false);
  const [sudah, setSudah] = useState(false);
  const terbaca = kodeTerbaca(kode);

  async function salin() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(terbaca);
        setTersalin(true);
        setGagalSalin(false);
        return;
      }
      throw new Error("clipboard tidak tersedia");
    } catch {
      setTersalin(false);
      setGagalSalin(true);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-5 flex items-center justify-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ background: "linear-gradient(135deg,#6d68ff,#35d399)" }}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l7 3v6c0 4-3 6.8-7 9-4-2.2-7-5-7-9V6l7-3z" />
              <path d="M9 12.2l2.1 2.1L15.5 10" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-tight">Kode pemulihanmu</span>
        </div>

        <section className="kartu-melayang px-5 py-7 sm:px-7">
          <h1 className="text-center text-lg font-semibold tracking-tight">Simpan kode pemulihan</h1>
          <p className="mt-1 text-center text-xs teks-lembut">
            Ini jalan masuk cadanganmu kalau passcode suatu saat lupa.
          </p>

          <div
            className="mt-5 rounded-2xl border px-4 py-5 text-center"
            style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
          >
            <p className="teks-muted text-[11px] uppercase tracking-[0.18em]">Kode pemulihan</p>
            <p
              className="angka mt-2 text-2xl font-semibold tracking-[0.14em] break-all sm:text-[1.7rem]"
              style={{ color: "var(--text)" }}
            >
              {terbaca}
            </p>
            <button type="button" className="tombol-garis mt-4 w-full" onClick={() => void salin()}>
              {tersalin ? "Tersalin ke papan klip" : "Salin kode"}
            </button>
            {gagalSalin ? (
              <p className="mt-2 text-[11px]" style={{ color: "var(--waspada)" }}>
                Papan klip tidak bisa dipakai di sini. Tulis kodenya manual (tekan lama pada kode
                untuk menyalin).
              </p>
            ) : null}
          </div>

          <div
            className="mt-4 rounded-xl px-3.5 py-3 text-[11px] leading-relaxed"
            style={{ background: "var(--waspada-lembut)", color: "var(--waspada)" }}
          >
            <p className="font-semibold">Kode ini hanya tampil sekali.</p>
            <p className="mt-1">
              Aplikasi tidak menyimpannya, jadi kode tidak bisa ditampilkan lagi setelah layar ini
              ditutup. Simpan di tempat aman, misalnya catatan di perangkat lain atau di atas kertas.
            </p>
            <p className="mt-1">
              Kalau passcode lupa: buka lewat kode ini, atau pulihkan dari berkas cadangan{" "}
              <span className="angka">.json</span> yang pernah kamu ekspor. Kodenya juga bisa
              dipakai untuk membuat passcode baru tanpa kehilangan data.
            </p>
          </div>

          <label className="mt-4 flex items-start gap-2.5 text-[11px] teks-lembut">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={sudah}
              onChange={(event) => setSudah(event.target.checked)}
            />
            <span>Aku sudah menyimpan kode ini di tempat yang aman.</span>
          </label>

          <button type="button" className="tombol-utama mt-4 w-full" disabled={!sudah} onClick={onSelesai}>
            Lanjut
          </button>

          <p className="mt-4 text-center text-[11px] teks-muted">
            Kode pemulihan hanya membuka data di browser ini. Tidak ada server yang menyimpannya.
          </p>
        </section>
      </div>
    </main>
  );
}
