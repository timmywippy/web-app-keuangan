"use client";

import { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { useToast } from "@/lib/ui/toast";

type Panel = "tutup" | "aktifkan" | "ganti" | "matikan" | "reset" | "kode" | "baru";

const MIN = 6;
const MAKS = 12;

export default function KeamananPanel() {
  const {
    pengaturan,
    kriptoTersedia,
    aturPasscode,
    kunciSekarang,
    ubahPasscode,
    matikanPasscode,
    perbaruiPetunjuk,
    lupakanSemua,
    masukLewatKode,
    punyaPemulihan,
    aturPasscodeBaru,
    buatKodePemulihanBaru,
    pesan: pesanAuth,
  } = useAuth();
  const { pesan } = useToast();

  const [panel, setPanel] = useState<Panel>("tutup");
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [petunjuk, setPetunjuk] = useState(pengaturan?.petunjuk ?? "");
  const [menit, setMenit] = useState(pengaturan?.kunciOtomatisMenit ?? 15);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const aktif = Boolean(pengaturan);

  function bersihkan() {
    setLama("");
    setBaru("");
    setUlang("");
    setGalat(null);
  }

  async function simpanAktifkan() {
    if (baru.length < MIN) {
      setGalat(`Passcode minimal ${MIN} angka.`);
      return;
    }
    if (baru !== ulang) {
      setGalat("Ulangi passcode belum sama.");
      return;
    }
    setSibuk(true);
    try {
      await aturPasscode(baru, { petunjuk, kunciOtomatisMenit: menit });
      bersihkan();
      setPanel("tutup");
      pesan("Passcode aktif", { nada: "sukses", detail: "data dienkripsi" });
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal mengaktifkan passcode.");
    } finally {
      setSibuk(false);
    }
  }

  async function simpanGanti() {
    if (baru.length < MIN) {
      setGalat(`Passcode baru minimal ${MIN} angka.`);
      return;
    }
    if (baru !== ulang) {
      setGalat("Ulangi passcode baru belum sama.");
      return;
    }
    setSibuk(true);
    const berhasil = await ubahPasscode(lama, baru);
    setSibuk(false);
    if (berhasil) {
      bersihkan();
      setPanel("tutup");
      pesan("Passcode diganti", { nada: "sukses", detail: "kode pemulihan baru dibuat" });
    } else {
      setGalat(pesanAuth ?? "Gagal mengganti passcode.");
    }
  }

  async function simpanKodePemulihan() {
    if (!lama) {
      setGalat("Masukkan passcode untuk membuat kode pemulihan.");
      return;
    }
    setSibuk(true);
    const berhasil = await buatKodePemulihanBaru(lama);
    setSibuk(false);
    if (berhasil) {
      bersihkan();
      setPanel("tutup");
      pesan("Kode pemulihan baru dibuat", { nada: "sukses", detail: "tampil sekali" });
    } else {
      setGalat(pesanAuth ?? "Passcode salah.");
    }
  }

  async function simpanPasscodeBaru() {
    if (baru.length < MIN) {
      setGalat(`Passcode baru minimal ${MIN} angka.`);
      return;
    }
    if (baru !== ulang) {
      setGalat("Ulangi passcode baru belum sama.");
      return;
    }
    setSibuk(true);
    const berhasil = await aturPasscodeBaru(baru);
    setSibuk(false);
    if (berhasil) {
      bersihkan();
      setPanel("tutup");
      pesan("Passcode baru aktif", { nada: "sukses", detail: "data dienkripsi ulang" });
    } else {
      setGalat(pesanAuth ?? "Gagal membuat passcode baru.");
    }
  }

  async function simpanMatikan() {
    setSibuk(true);
    const berhasil = await matikanPasscode(lama);
    setSibuk(false);
    if (berhasil) {
      bersihkan();
      setPanel("tutup");
      pesan("Passcode dimatikan", { nada: "peringatan", detail: "data tak lagi terenkripsi" });
    } else {
      setGalat(pesanAuth ?? "Passcode salah.");
    }
  }

  return (
    <section className="kartu p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold tracking-tight">Keamanan</h2>
        <span
          className="pil"
          style={
            aktif
              ? { background: "var(--masuk-lembut)", color: "var(--masuk)" }
              : { background: "var(--surface-3)", color: "var(--muted)" }
          }
        >
          {aktif ? "Passcode aktif" : "Tanpa passcode"}
        </span>
      </div>

      <p className="mt-2 text-[11px] teks-lembut">
        {aktif
          ? "Data disimpan dalam bentuk terenkripsi (AES-GCM, kunci dari PBKDF2 atas passcodemu). Kunci hanya ada di memori tab, jadi memuat ulang halaman otomatis mengunci lagi."
          : kriptoTersedia
            ? "Aktifkan passcode untuk mengenkripsi data di browser ini. Tanpa passcode, data tetap tersimpan apa adanya di localStorage."
            : "Browser atau alamat ini tidak mendukung Web Crypto (butuh HTTPS), jadi passcode belum bisa dipakai."}
      </p>

      {aktif ? (
        <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3">
          <div className="kartu-lunak px-3 py-2">
            <dt className="teks-muted">Panjang passcode</dt>
            <dd className="angka font-semibold">{pengaturan?.panjang} angka</dd>
          </div>
          <div className="kartu-lunak px-3 py-2">
            <dt className="teks-muted">Kunci otomatis</dt>
            <dd className="font-semibold">
              {pengaturan?.kunciOtomatisMenit ? `${pengaturan.kunciOtomatisMenit} menit` : "Tidak pernah"}
            </dd>
          </div>
          <div className="kartu-lunak px-3 py-2">
            <dt className="teks-muted">Kode pemulihan</dt>
            <dd className="font-semibold">{punyaPemulihan ? "Aktif" : "Belum ada"}</dd>
          </div>
        </dl>
      ) : null}

      {masukLewatKode ? (
        <div
          className="mt-3 rounded-xl px-3.5 py-3 text-[11px] leading-relaxed"
          style={{ background: "var(--waspada-lembut)", color: "var(--waspada)" }}
        >
          <p className="font-semibold">Kamu masuk lewat kode pemulihan.</p>
          <p className="mt-1">
            Passcode lama tidak diketahui, jadi aplikasi menawarkan membuat passcode baru. Kode
            pemulihan yang kamu pakai tetap berlaku setelah itu.
          </p>
          <button
            type="button"
            className="tombol-garis mt-2 w-full"
            onClick={() => {
              bersihkan();
              setPanel("baru");
            }}
          >
            Buat passcode baru
          </button>
        </div>
      ) : null}

      {aktif ? (
        <div className="mt-3 space-y-2 border-t pt-3" style={{ borderColor: "var(--border)" }}>
          <label className="block">
            <span className="label-kecil">Petunjuk passcode (opsional)</span>
            <input
              className="kolom-input mt-1.5"
              value={petunjuk}
              maxLength={80}
              placeholder="cth. tanggal lahir + 1"
              onChange={(event) => setPetunjuk(event.target.value)}
            />
          </label>
          <label className="block">
            <span className="label-kecil">Kunci otomatis setelah idle</span>
            <select
              className="kolom-input mt-1.5"
              value={menit}
              onChange={(event) => setMenit(Number(event.target.value))}
            >
              <option value={0}>Tidak pernah</option>
              <option value={1}>1 menit</option>
              <option value={5}>5 menit</option>
              <option value={15}>15 menit</option>
              <option value={30}>30 menit</option>
            </select>
          </label>
          <button
            type="button"
            className="tombol-garis w-full"
            onClick={() => {
              perbaruiPetunjuk(petunjuk, menit);
              pesan("Pengaturan keamanan disimpan", { nada: "sukses" });
            }}
          >
            Simpan pengaturan
          </button>
        </div>
      ) : null}

      {galat ? (
        <p
          className="mt-3 rounded-xl px-3 py-2 text-[11px]"
          style={{ background: "var(--keluar-lembut)", color: "var(--keluar)" }}
        >
          {galat}
        </p>
      ) : null}

      {panel === "aktifkan" ? (
        <div className="mt-3 space-y-2 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
          <p className="text-[11px] font-semibold">Aktifkan passcode</p>
          <input
            className="kolom-input angka"
            placeholder={`Passcode baru (${MIN}-${MAKS} angka)`}
            inputMode="numeric"
            maxLength={MAKS}
            value={baru}
            onChange={(event) => setBaru(event.target.value.replace(/\D/g, ""))}
          />
          <input
            className="kolom-input angka"
            placeholder="Ulangi passcode"
            inputMode="numeric"
            maxLength={MAKS}
            value={ulang}
            onChange={(event) => setUlang(event.target.value.replace(/\D/g, ""))}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="tombol-utama flex-1"
              disabled={sibuk}
              onClick={() => void simpanAktifkan()}
            >
              {sibuk ? "Menyiapkan…" : "Aktifkan passcode"}
            </button>
            <button
              type="button"
              className="tombol-garis"
              onClick={() => {
                bersihkan();
                setPanel("tutup");
              }}
            >
              Batal
            </button>
          </div>
          <p className="text-[11px] teks-muted">
            Data yang sudah ada langsung dienkripsi, dan halaman akan terkunci lagi setiap kali
            dibuka ulang.
          </p>
        </div>
      ) : null}

      {panel === "ganti" ? (
        <div className="mt-3 space-y-2 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
          <p className="text-[11px] font-semibold">Ganti passcode</p>
          <input
            className="kolom-input angka"
            placeholder="Passcode sekarang"
            inputMode="numeric"
            maxLength={MAKS}
            value={lama}
            onChange={(event) => setLama(event.target.value.replace(/\D/g, ""))}
          />
          <input
            className="kolom-input angka"
            placeholder={`Passcode baru (${MIN}-${MAKS} angka)`}
            inputMode="numeric"
            maxLength={MAKS}
            value={baru}
            onChange={(event) => setBaru(event.target.value.replace(/\D/g, ""))}
          />
          <input
            className="kolom-input angka"
            placeholder="Ulangi passcode baru"
            inputMode="numeric"
            maxLength={MAKS}
            value={ulang}
            onChange={(event) => setUlang(event.target.value.replace(/\D/g, ""))}
          />
          <div className="flex gap-2">
            <button type="button" className="tombol-utama flex-1" disabled={sibuk} onClick={() => void simpanGanti()}>
              {sibuk ? "Menyimpan…" : "Simpan passcode baru"}
            </button>
            <button
              type="button"
              className="tombol-garis"
              onClick={() => {
                bersihkan();
                setPanel("tutup");
              }}
            >
              Batal
            </button>
          </div>
        </div>
      ) : null}

      {panel === "matikan" ? (
        <div className="mt-3 space-y-2 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
          <p className="text-[11px]" style={{ color: "var(--waspada)" }}>
            Kalau passcode dimatikan, data ditulis kembali tanpa enkripsi. Siapa pun yang memakai
            browser ini bisa membukanya.
          </p>
          <input
            className="kolom-input angka"
            placeholder="Masukkan passcode"
            inputMode="numeric"
            maxLength={MAKS}
            value={lama}
            onChange={(event) => setLama(event.target.value.replace(/\D/g, ""))}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="tombol-utama flex-1"
              style={{ background: "var(--waspada)", color: "#fff" }}
              disabled={sibuk}
              onClick={() => void simpanMatikan()}
            >
              {sibuk ? "Memproses…" : "Matikan passcode"}
            </button>
            <button
              type="button"
              className="tombol-garis"
              onClick={() => {
                bersihkan();
                setPanel("tutup");
              }}
            >
              Batal
            </button>
          </div>
        </div>
      ) : null}

      {panel === "kode" ? (
        <div className="mt-3 space-y-2 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
          <p className="text-[11px] font-semibold">
            {punyaPemulihan ? "Buat kode pemulihan baru" : "Buat kode pemulihan"}
          </p>
          <p className="text-[11px] teks-lembut">
            Kode baru tampil sekali dan hanya bisa dipakai di browser ini. Kalau kode pemulihan lama
            masih ada, kode itulah yang berhenti berlaku setelah kode baru dibuat.
          </p>
          <input
            className="kolom-input angka"
            placeholder="Passcode sekarang"
            inputMode="numeric"
            maxLength={MAKS}
            value={lama}
            onChange={(event) => setLama(event.target.value.replace(/\D/g, ""))}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="tombol-utama flex-1"
              disabled={sibuk}
              onClick={() => void simpanKodePemulihan()}
            >
              {sibuk ? "Menyiapkan…" : "Buat kode pemulihan"}
            </button>
            <button
              type="button"
              className="tombol-garis"
              onClick={() => {
                bersihkan();
                setPanel("tutup");
              }}
            >
              Batal
            </button>
          </div>
        </div>
      ) : null}

      {panel === "baru" ? (
        <div className="mt-3 space-y-2 rounded-xl border p-3" style={{ borderColor: "var(--border)" }}>
          <p className="text-[11px] font-semibold">Buat passcode baru (tanpa passcode lama)</p>
          <input
            className="kolom-input angka"
            placeholder={`Passcode baru (${MIN}-${MAKS} angka)`}
            inputMode="numeric"
            maxLength={MAKS}
            value={baru}
            onChange={(event) => setBaru(event.target.value.replace(/\D/g, ""))}
          />
          <input
            className="kolom-input angka"
            placeholder="Ulangi passcode baru"
            inputMode="numeric"
            maxLength={MAKS}
            value={ulang}
            onChange={(event) => setUlang(event.target.value.replace(/\D/g, ""))}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="tombol-utama flex-1"
              disabled={sibuk}
              onClick={() => void simpanPasscodeBaru()}
            >
              {sibuk ? "Menyimpan…" : "Simpan passcode baru"}
            </button>
            <button
              type="button"
              className="tombol-garis"
              onClick={() => {
                bersihkan();
                setPanel("tutup");
              }}
            >
              Batal
            </button>
          </div>
          <p className="text-[11px] teks-muted">
            Dipakai kalau passcode lama sudah lupa dan kamu masuk lewat kode pemulihan. Data
            dienkripsi ulang dengan kunci baru, tanpa kehilangan catatan.
          </p>
        </div>
      ) : null}

      {panel === "reset" ? (
        <div className="mt-3 space-y-2 rounded-xl border p-3" style={{ borderColor: "var(--keluar)" }}>
          <p className="text-[11px]" style={{ color: "var(--keluar)" }}>
            Semua transaksi dan pengaturan passcode di browser ini dihapus permanen. Pastikan sudah
            punya cadangan .json atau .xlsx.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              className="tombol-utama flex-1"
              style={{ background: "var(--keluar)", color: "#fff" }}
              onClick={() => void lupakanSemua()}
            >
              Ya, hapus semuanya
            </button>
            <button type="button" className="tombol-garis" onClick={() => setPanel("tutup")}>
              Batal
            </button>
          </div>
        </div>
      ) : null}

      {panel === "tutup" ? (
        <div className="mt-3 flex flex-wrap gap-2 border-t pt-3" style={{ borderColor: "var(--border)" }}>
          {!aktif && kriptoTersedia ? (
            <button type="button" className="tombol-utama" onClick={() => setPanel("aktifkan")}>
              Aktifkan passcode
            </button>
          ) : null}
          {aktif ? (
            <button
              type="button"
              className="tombol-utama"
              onClick={() => {
                kunciSekarang();
                pesan("Aplikasi dikunci", { nada: "info" });
              }}
            >
              Kunci sekarang
            </button>
          ) : null}
          {aktif ? (
            <button type="button" className="tombol-garis" onClick={() => setPanel("ganti")}>
              Ganti passcode
            </button>
          ) : null}
          {aktif ? (
            <button
              type="button"
              className="tombol-garis"
              onClick={() => {
                bersihkan();
                setPanel("kode");
              }}
            >
              {punyaPemulihan ? "Buat kode pemulihan baru" : "Buat kode pemulihan"}
            </button>
          ) : null}
          {aktif ? (
            <button type="button" className="tombol-garis" onClick={() => setPanel("matikan")}>
              Matikan passcode
            </button>
          ) : null}
          {aktif ? (
            <button
              type="button"
              className="tombol-halus"
              style={{ background: "var(--keluar-lembut)", color: "var(--keluar)" }}
              onClick={() => setPanel("reset")}
            >
              Lupakan &amp; reset
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
