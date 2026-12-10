"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { PANJANG_PASSCODE_MAKS, PANJANG_PASSCODE_MIN } from "@/lib/auth/authStore";
import { normalkanDaftar } from "@/lib/storage/localStore";
import type { Transaction } from "@/lib/types";

type Mode = "atur" | "buka" | "pulih";

function Titik({ terisi }: { terisi: boolean }) {
  return (
    <span
      className={`h-2.5 w-2.5 rounded-full border transition-all ${
        terisi ? "scale-110 border-transparent" : "border-current opacity-30"
      }`}
      style={terisi ? { background: "var(--brand)" } : undefined}
    />
  );
}

function PapanAngka({
  onAngka,
  onHapus,
  nonaktif,
}: {
  onAngka: (angka: string) => void;
  onHapus: () => void;
  nonaktif: boolean;
}) {
  const tombol = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const gaya =
    "angka flex h-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-xl font-semibold text-[var(--text)] transition active:scale-[0.97] hover:bg-[var(--surface-3)] disabled:opacity-40";
  return (
    <div className="mx-auto grid w-full max-w-[17rem] grid-cols-3 gap-2.5">
      {tombol.map((angka) => (
        <button
          key={angka}
          type="button"
          disabled={nonaktif}
          onClick={() => onAngka(angka)}
          className={gaya}
        >
          {angka}
        </button>
      ))}
      <span />
      <button type="button" disabled={nonaktif} onClick={() => onAngka("0")} className={gaya}>
        0
      </button>
      <button
        type="button"
        disabled={nonaktif}
        onClick={onHapus}
        className={gaya}
        aria-label="Hapus satu angka"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6H9L3 12l6 6h11a1 1 0 001-1V7a1 1 0 00-1-1z" />
          <path d="M17 9.5l-5 5M12 9.5l5 5" />
        </svg>
      </button>
    </div>
  );
}

export default function LockScreen() {
  const {
    status,
    pengaturan,
    pesan,
    kriptoTersedia,
    aturPasscode,
    buka,
    lupakanSemua,
    pulihkanCadangan,
    lanjutTanpaPasscode,
    bersihkanPesan,
  } = useAuth();

  const mode: Mode = status === "belum-diatur" ? "atur" : pengaturan ? "buka" : "pulih";

  const [pin, setPin] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [langkah, setLangkah] = useState<"baru" | "ulang">("baru");
  const [petunjuk, setPetunjuk] = useState("");
  const [menit, setMenit] = useState(15);
  const [sibuk, setSibuk] = useState(false);
  const [lokal, setLokal] = useState<string | null>(null);
  const [tampilPetunjuk, setTampilPetunjuk] = useState(false);
  const [konfirmasiReset, setKonfirmasiReset] = useState(false);
  const [namaBerkas, setNamaBerkas] = useState<string | null>(null);
  const berkasRef = useRef<HTMLInputElement | null>(null);

  const sedangMengetik = langkah === "ulang" && mode === "atur";
  const pinAktif = sedangMengetik ? konfirmasi : pin;
  const setPinAktif = sedangMengetik ? setKonfirmasi : setPin;
  const panjangSasaran =
    mode === "buka" && pengaturan
      ? pengaturan.panjang
      : Math.max(pinAktif.length, PANJANG_PASSCODE_MIN);

  const kirimBuka = useCallback(
    async (nilai: string) => {
      if (nilai.length < PANJANG_PASSCODE_MIN) return;
      setSibuk(true);
      const berhasil = await buka(nilai);
      setSibuk(false);
      if (!berhasil) {
        setPin("");
        setKonfirmasi("");
      }
    },
    [buka],
  );

  const tambahAngka = useCallback(
    (angka: string) => {
      if (sibuk) return;
      bersihkanPesan();
      const berikutnya = (pinAktif + angka).slice(0, PANJANG_PASSCODE_MAKS);
      setPinAktif(berikutnya);
      if (mode === "buka" && pengaturan && berikutnya.length === pengaturan.panjang) {
        void kirimBuka(berikutnya);
      }
    },
    [bersihkanPesan, kirimBuka, mode, pengaturan, pinAktif, sibuk, setPinAktif],
  );

  const hapusAngka = useCallback(() => {
    if (sibuk) return;
    bersihkanPesan();
    setPinAktif(pinAktif.slice(0, -1));
  }, [bersihkanPesan, pinAktif, setPinAktif, sibuk]);

  // Dukungan papan tik fisik (laptop/desktop).
  useEffect(() => {
    function padaTombol(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (/^[0-9]$/.test(event.key)) {
        tambahAngka(event.key);
      } else if (event.key === "Backspace") {
        hapusAngka();
      } else if (event.key === "Enter") {
        if (mode === "buka" && pinAktif.length >= PANJANG_PASSCODE_MIN) void kirimBuka(pinAktif);
        else if (mode === "atur" && langkah === "ulang") void selesaikanAtur();
        else if (mode === "atur" && pin.length >= PANJANG_PASSCODE_MIN) setLangkah("ulang");
      }
    }
    window.addEventListener("keydown", padaTombol);
    return () => window.removeEventListener("keydown", padaTombol);
  });

  async function selesaikanAtur() {
    if (konfirmasi.length < PANJANG_PASSCODE_MIN) {
      setLokal("Ulangi passcode sesuai yang tadi.");
      return;
    }
    if (konfirmasi !== pin) {
      setLokal("Ulangi passcode tidak sama. Coba lagi.");
      setKonfirmasi("");
      setLangkah("baru");
      setPin("");
      return;
    }
    setSibuk(true);
    try {
      await aturPasscode(pin, { petunjuk, kunciOtomatisMenit: menit });
      setLokal(null);
    } catch (err) {
      setLokal(err instanceof Error ? err.message : "Gagal membuat passcode.");
    } finally {
      setSibuk(false);
    }
  }

  async function tanganiBerkas(berkas: File) {
    setLokal(null);
    try {
      const teks = await berkas.text();
      const diurai: unknown = JSON.parse(teks);
      const kandidat =
        diurai && typeof diurai === "object" && !Array.isArray(diurai)
          ? (diurai as { transaksi?: unknown }).transaksi
          : diurai;
      const data = normalkanDaftar(kandidat);
      if (data.length === 0) {
        setLokal("Berkas cadangan tidak berisi transaksi yang bisa dibaca.");
        return;
      }
      const berhasil = await pulihkanCadangan(data as Transaction[]);
      if (berhasil) setNamaBerkas(`${data.length} transaksi dipulihkan dari ${berkas.name}.`);
    } catch {
      setLokal("Berkas cadangan tidak bisa dibaca (harus .json hasil ekspor aplikasi ini).");
    }
  }

  const judul =
    mode === "atur" ? "Buat passcode" : mode === "buka" ? "Buka kunci" : "Data terkunci tanpa kunci";
  const subjudul =
    mode === "atur"
      ? "Passcode ini mengunci aplikasi sekaligus mengenkripsi data di browser ini. Hanya tersimpan di perangkat ini."
      : mode === "buka"
        ? "Masukkan passcode untuk membuka catatan keuanganmu."
        : "";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ background: "linear-gradient(135deg,#6d68ff,#35d399)" }}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M5 16V11M10 16V7M15 16V12M20 16V9" />
            </svg>
          </span>
          <span className="text-sm font-semibold tracking-tight">Keuangan Bisnis &amp; Pribadi</span>
        </div>

        <section className="kartu-melayang px-5 py-7 sm:px-7">
          <h1 className="text-center text-lg font-semibold tracking-tight">{judul}</h1>
          {subjudul ? <p className="mt-1 text-center text-xs teks-lembut">{subjudul}</p> : null}

          {pesan ? (
            <p className="mt-4 rounded-xl px-3 py-2 text-xs" style={{ background: "var(--keluar-lembut)", color: "var(--keluar)" }}>
              {pesan}
            </p>
          ) : null}
          {lokal ? (
            <p className="mt-4 rounded-xl px-3 py-2 text-xs" style={{ background: "var(--waspada-lembut)", color: "var(--waspada)" }}>
              {lokal}
            </p>
          ) : null}
          {namaBerkas ? (
            <p className="mt-4 rounded-xl px-3 py-2 text-xs" style={{ background: "var(--masuk-lembut)", color: "var(--masuk)" }}>
              {namaBerkas}
            </p>
          ) : null}

          {mode === "pulih" ? (
            <div className="mt-5 space-y-3 text-xs teks-lembut">
              <p>
                Kunci untuk membuka data lama sudah tidak ada. Dua pilihan yang aman: pulihkan dari
                berkas cadangan <span className="angka">.json</span>, atau reset lalu mulai mencatat
                dari nol.
              </p>
              <button type="button" className="tombol-garis w-full" onClick={() => berkasRef.current?.click()}>
                Pulihkan dari cadangan .json
              </button>
              <button
                type="button"
                className="tombol-garis w-full"
                style={{ borderColor: "var(--keluar)", color: "var(--keluar)" }}
                onClick={() => setKonfirmasiReset(true)}
              >
                Reset data lokal &amp; mulai baru
              </button>
              {konfirmasiReset ? (
                <div className="kartu-lunak space-y-2 p-3">
                  <p className="text-xs" style={{ color: "var(--keluar)" }}>
                    Semua catatan lokal di browser ini dihapus dan tidak bisa dikembalikan.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="tombol-utama flex-1"
                      style={{ background: "var(--keluar)", color: "#fff" }}
                      onClick={() => void lupakanSemua()}
                    >
                      Ya, hapus
                    </button>
                    <button type="button" className="tombol-garis" onClick={() => setKonfirmasiReset(false)}>
                      Batal
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {mode !== "pulih" ? (
            <>
              <div
                className="mt-6 flex items-center justify-center gap-2.5"
                style={{ color: "var(--muted)" }}
                aria-label={`${pinAktif.length} dari ${panjangSasaran} angka terisi`}
              >
                {Array.from({ length: panjangSasaran }).map((_, indeks) => (
                  <Titik key={indeks} terisi={indeks < pinAktif.length} />
                ))}
              </div>

              <p className="mt-2 text-center text-[11px] teks-muted">
                {mode === "atur" && langkah === "baru"
                  ? `${PANJANG_PASSCODE_MIN}-${PANJANG_PASSCODE_MAKS} angka`
                  : mode === "atur"
                    ? "Ulangi passcode yang sama"
                    : sibuk
                      ? "Membuka…"
                      : `${pinAktif.length}/${panjangSasaran} angka`}
              </p>

              <div className="mt-5">
                <PapanAngka onAngka={tambahAngka} onHapus={hapusAngka} nonaktif={sibuk} />
              </div>

              {mode === "buka" ? (
                <div className="mt-4 space-y-3">
                  {pengaturan?.petunjuk ? (
                    <p className="text-center text-[11px] teks-muted">
                      Petunjuk: <span className="font-semibold">{pengaturan.petunjuk}</span>
                    </p>
                  ) : (
                    <p className="text-center text-[11px] teks-muted">
                      <button type="button" className="underline" onClick={() => setTampilPetunjuk((nilai) => !nilai)}>
                        Lupa passcode?
                      </button>
                    </p>
                  )}
                  {tampilPetunjuk || !pengaturan?.petunjuk ? (
                    tampilPetunjuk ? (
                      <div className="kartu-lunak p-3 text-[11px] teks-lembut">
                        Passcode tidak bisa dipulihkan (tidak ada server yang menyimpannya). Kalau lupa,
                        satu-satunya jalan adalah hapus data lokal lalu pulihkan dari berkas cadangan{" "}
                        <span className="angka">.json</span> atau <span className="angka">.xlsx</span>.
                        <div className="mt-2 flex gap-2">
                          <button type="button" className="tombol-halus" onClick={() => berkasRef.current?.click()}>
                            Pulihkan dari .json
                          </button>
                          <button
                            type="button"
                            className="tombol-halus"
                            style={{ background: "var(--keluar-lembut)", color: "var(--keluar)" }}
                            onClick={() => void lupakanSemua()}
                          >
                            Lupakan &amp; reset
                          </button>
                        </div>
                      </div>
                    ) : null
                  ) : null}
                  <button
                    type="button"
                    className="tombol-utama w-full"
                    disabled={sibuk || pinAktif.length < PANJANG_PASSCODE_MIN}
                    onClick={() => void kirimBuka(pinAktif)}
                  >
                    {sibuk ? "Membuka…" : "Buka"}
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {langkah === "baru" ? (
                    <>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className="block">
                          <span className="label-kecil">Petunjuk (opsional)</span>
                          <input
                            className="kolom-input mt-1"
                            value={petunjuk}
                            maxLength={80}
                            placeholder="cth. tanggal lahir + 1"
                            onChange={(event) => setPetunjuk(event.target.value)}
                          />
                        </label>
                        <label className="block">
                          <span className="label-kecil">Kunci otomatis</span>
                          <select
                            className="kolom-input mt-1"
                            value={menit}
                            onChange={(event) => setMenit(Number(event.target.value))}
                          >
                            <option value={0}>Tidak pernah</option>
                            <option value={1}>Setelah 1 menit</option>
                            <option value={5}>Setelah 5 menit</option>
                            <option value={15}>Setelah 15 menit</option>
                            <option value={30}>Setelah 30 menit</option>
                          </select>
                        </label>
                      </div>
                      <button
                        type="button"
                        className="tombol-utama w-full"
                        disabled={pin.length < PANJANG_PASSCODE_MIN}
                        onClick={() => {
                          setLokal(null);
                          setLangkah("ulang");
                        }}
                      >
                        Lanjut
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="tombol-utama w-full"
                        disabled={sibuk || konfirmasi.length < PANJANG_PASSCODE_MIN}
                        onClick={() => void selesaikanAtur()}
                      >
                        {sibuk ? "Menyiapkan…" : "Aktifkan passcode"}
                      </button>
                      <button
                        type="button"
                        className="tombol-garis w-full"
                        onClick={() => {
                          setLangkah("baru");
                          setKonfirmasi("");
                        }}
                      >
                        Ganti passcode
                      </button>
                    </>
                  )}
                  <div className="space-y-1.5">
                    <button type="button" className="tombol-halus w-full" onClick={lanjutTanpaPasscode}>
                      {kriptoTersedia
                        ? "Lewati dulu, lanjut tanpa passcode"
                        : "Lanjut tanpa passcode (browser ini tidak mendukung)"}
                    </button>
                    {kriptoTersedia ? (
                      <p className="text-[11px] teks-muted">
                        Tanpa passcode, catatan disimpan apa adanya di browser ini. Passcode bisa
                        dinyalakan kapan saja dari panel Keamanan.
                      </p>
                    ) : null}
                  </div>
                </div>
              )}
            </>
          ) : null}

          <p className="mt-6 text-center text-[11px] teks-muted">
            Data tersimpan hanya di browser ini (local-first) dan terikat pada alamat situs.
          </p>
        </section>
      </div>
      <input
        ref={berkasRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(event) => {
          const berkas = event.target.files?.[0];
          if (berkas) void tanganiBerkas(berkas);
          event.target.value = "";
        }}
      />
    </main>
  );
}
