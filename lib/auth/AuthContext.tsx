"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import type { Transaction } from "../types";
import {
  ITERASI_PBKDF2,
  samaAman,
  saltAcak,
  turunkanKunciMentah,
  webCryptoTersedia,
} from "./crypto";
import { balutKembali, buatPemulihan, bukaDenganKode } from "./kodePemulihan";
import {
  bacaPengaturanAuth,
  hapusPengaturanAuth,
  tulisPengaturanAuth,
  type PengaturanAuth,
  type PengaturanPemulihan,
} from "./authStore";
import {
  gantiSemua,
  kosongkanSemua,
  listTransactions,
  normalkanDaftar,
  statusPenyimpanan,
  STORAGE_KEY,
} from "../storage/localStore";

/**
 * Gerbang passcode lokal.
 *
 * - `kunci` hanya hidup di memori tab. Karena itu, memuat ulang halaman = terkunci lagi.
 * - Data ditulis dalam bentuk terenkripsi selama passcode aktif.
 * - Kunci otomatis (idle) disetel lewat `kunciOtomatisMenit`.
 * - Kode pemulihan (lihat `lib/auth/kodePemulihan.ts`) menjadi jalur masuk alternatif:
 *   kode itu dibungkus dengan kunci data, jadi bisa membuka catatan tanpa passcode dan
 *   dipakai untuk membuat passcode baru. Kode hanya ditampilkan sekali, lewat
 *   `kodePemulihanBaru` (state memori, tidak pernah ditulis ke localStorage).
 */

export type StatusAuth = "memuat" | "belum-diatur" | "terkunci" | "terbuka";

export interface OpsiAturPasscode {
  petunjuk: string;
  kunciOtomatisMenit: number;
}

interface NilaiAuth {
  status: StatusAuth;
  kunci: CryptoKey | null;
  pengaturan: PengaturanAuth | null;
  pesan: string | null;
  kriptoTersedia: boolean;
  /** Kode pemulihan yang baru dibuat dan belum dikonfirmasi disimpan pengguna (sekali tampil). */
  kodePemulihanBaru: string | null;
  /** True kalau sesi ini dibuka lewat kode pemulihan (passcode lama tidak diketahui). */
  masukLewatKode: boolean;
  /** True kalau pengaturan auth punya jalur kode pemulihan. */
  punyaPemulihan: boolean;
  aturPasscode: (passcode: string, opsi: OpsiAturPasscode) => Promise<void>;
  buka: (passcode: string) => Promise<boolean>;
  kunciSekarang: () => void;
  ubahPasscode: (lama: string, baru: string) => Promise<boolean>;
  matikanPasscode: (passcode: string) => Promise<boolean>;
  perbaruiPetunjuk: (petunjuk: string, menit: number) => void;
  lupakanSemua: () => Promise<void>;
  pulihkanCadangan: (data: Transaction[]) => Promise<boolean>;
  lanjutTanpaPasscode: () => void;
  bersihkanPesan: () => void;
  /** Buka aplikasi memakai kode pemulihan (tanpa passcode). */
  bukaDenganKodePemulihan: (kode: string) => Promise<boolean>;
  /** Buat passcode baru tanpa perlu passcode lama (dipakai setelah masuk lewat kode pemulihan). */
  aturPasscodeBaru: (baru: string) => Promise<boolean>;
  /** Bikin kode pemulihan baru (kode lama tidak berlaku lagi) dengan memverifikasi passcode. */
  buatKodePemulihanBaru: (passcode: string) => Promise<boolean>;
  konfirmasiKodePemulihan: () => void;
}

const KonteksAuth = createContext<NilaiAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<StatusAuth>("memuat");
  const [kunci, setKunci] = useState<CryptoKey | null>(null);
  const [pengaturan, setPengaturan] = useState<PengaturanAuth | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [kodePemulihanBaru, setKodePemulihanBaru] = useState<string | null>(null);
  const [masukLewatKode, setMasukLewatKode] = useState(false);
  const kriptoTersedia = useMemo(() => webCryptoTersedia(), []);
  const terakhirAktif = useRef<number>(Date.now());
  /** Kunci kode pemulihan di memori saja: dipakai membungkus ulang kunci data tanpa mengetik kode lagi. */
  const kunciKodeRef = useRef<CryptoKey | null>(null);

  // 1. Tentukan keadaan awal: belum diatur, terkunci, atau ada data terkunci tanpa pengaturan.
  useEffect(() => {
    let aktif = true;
    try {
      const tersimpan = bacaPengaturanAuth();
      if (!aktif) return;
      if (tersimpan) {
        setPengaturan(tersimpan);
        setStatus("terkunci");
      } else if (statusPenyimpanan() === "terenkripsi") {
        setPesan(
          "Ada data terenkripsi di browser ini, tetapi pengaturan passcode-nya hilang. Membuka dengan passcode tidak mungkin lagi: pulihkan dari berkas cadangan .json, atau reset lalu mulai dari nol.",
        );
        setPengaturan(null);
        setStatus("terkunci");
      } else {
        setStatus("belum-diatur");
      }
    } catch {
      if (aktif) setStatus("belum-diatur");
    }
    return () => {
      aktif = false;
    };
  }, []);

  // 2. Kunci otomatis setelah tidak ada aktivitas.
  useEffect(() => {
    const menit = pengaturan?.kunciOtomatisMenit ?? 0;
    if (status !== "terbuka" || !menit) return () => undefined;

    const tandaiAktif = () => {
      terakhirAktif.current = Date.now();
    };
    const peristiwa: (keyof WindowEventMap)[] = [
      "pointerdown",
      "keydown",
      "wheel",
      "touchstart",
      "focus",
    ];
    peristiwa.forEach((nama) => window.addEventListener(nama, tandaiAktif, { passive: true }));
    terakhirAktif.current = Date.now();

    const id = window.setInterval(() => {
      if (Date.now() - terakhirAktif.current >= menit * 60_000) {
        kunciKodeRef.current = null;
        setMasukLewatKode(false);
        setKunci(null);
        setStatus("terkunci");
        setPesan("Terkunci otomatis setelah tidak ada aktivitas.");
      }
    }, 20_000);

    return () => {
      peristiwa.forEach((nama) => window.removeEventListener(nama, tandaiAktif));
      window.clearInterval(id);
    };
  }, [status, pengaturan?.kunciOtomatisMenit]);

  /** Simpan pengaturan auth + kunci di memori. `kodeKode` = kode pemulihan yang perlu dikonfirmasi. */
  const pasangSesi = useCallback(
    (
      baru: PengaturanAuth,
      kunciData: CryptoKey,
      opsi: { kode?: string | null; kunciKode?: CryptoKey | null; lewatKode?: boolean } = {},
    ) => {
      terakhirAktif.current = Date.now();
      setPengaturan(baru);
      setKunci(kunciData);
      setStatus("terbuka");
      setPesan(null);
      setMasukLewatKode(opsi.lewatKode ?? false);
      if (opsi.kunciKode !== undefined) kunciKodeRef.current = opsi.kunciKode ?? null;
      setKodePemulihanBaru(opsi.kode ?? null);
    },
    [],
  );

  const aturPasscode = useCallback(
    async (passcode: string, opsi: OpsiAturPasscode) => {
      if (!kriptoTersedia) throw new Error("Web Crypto tidak tersedia.");
      const salt = saltAcak();
      const { key, verifier, mentah } = await turunkanKunciMentah(passcode, salt, ITERASI_PBKDF2);
      const pemulihanBaru = await buatPemulihan(mentah);
      const sekarang = new Date().toISOString();
      const baru: PengaturanAuth = {
        versi: 1,
        salt,
        iterasi: ITERASI_PBKDF2,
        verifier,
        panjang: passcode.length,
        petunjuk: opsi.petunjuk.trim().slice(0, 80),
        kunciOtomatisMenit: opsi.kunciOtomatisMenit,
        dibuat: sekarang,
        diperbarui: sekarang,
        pemulihan: pemulihanBaru.pengaturan,
      };

      // Data lama (masih berbentuk terbuka) dibaca dulu, lalu ditulis ulang dalam bentuk terenkripsi.
      let lama: Transaction[] = [];
      try {
        lama = await listTransactions(null);
      } catch {
        lama = [];
      }

      tulisPengaturanAuth(baru);
      try {
        await gantiSemua(lama, key);
      } catch {
        hapusPengaturanAuth();
        throw new Error("Gagal mengenkripsi data. Passcode tidak diaktifkan.");
      }

      pasangSesi(baru, key, {
        kode: pemulihanBaru.kode,
        kunciKode: pemulihanBaru.kunciPemulihan,
      });
    },
    [kriptoTersedia, pasangSesi],
  );

  const buka = useCallback(
    async (passcode: string) => {
      const tersimpan = bacaPengaturanAuth();
      if (!tersimpan) {
        setPesan("Pengaturan passcode tidak ditemukan di browser ini.");
        return false;
      }
      let hasil;
      try {
        hasil = await turunkanKunciMentah(passcode, tersimpan.salt, tersimpan.iterasi);
      } catch {
        setPesan("Browser ini tidak bisa menjalankan proses kunci (butuh HTTPS).");
        return false;
      }
      if (!samaAman(hasil.verifier, tersimpan.verifier)) {
        setPesan("Passcode salah. Coba lagi.");
        return false;
      }

      // Perbaikan otomatis: passcode aktif tapi data masih bentuk terbuka -> enkripsi ulang.
      try {
        if (statusPenyimpanan() === "terbuka") {
          const daftar = await listTransactions(null);
          await gantiSemua(daftar, hasil.key);
        }
      } catch {
        /* dibiarkan: masalahnya akan terlihat saat membaca data */
      }

      pasangSesi(tersimpan, hasil.key, { kode: null });
      return true;
    },
    [pasangSesi],
  );

  const kunciSekarang = useCallback(() => {
    kunciKodeRef.current = null;
    setMasukLewatKode(false);
    setKunci(null);
    setStatus((sebelum) => (sebelum === "terbuka" ? "terkunci" : sebelum));
    setPesan(null);
  }, []);

  const ubahPasscode = useCallback(
    async (lama: string, baru: string) => {
      const tersimpan = bacaPengaturanAuth();
      if (!tersimpan || !kunci) {
        setPesan("Buka kunci dulu sebelum mengganti passcode.");
        return false;
      }
      const cek = await turunkanKunciMentah(lama, tersimpan.salt, tersimpan.iterasi);
      if (!samaAman(cek.verifier, tersimpan.verifier)) {
        setPesan("Passcode lama salah.");
        return false;
      }
      let daftar: Transaction[];
      try {
        daftar = await listTransactions(kunci);
      } catch {
        setPesan("Data tidak bisa dibaca dengan kunci saat ini.");
        return false;
      }
      const salt = saltAcak();
      const hasil = await turunkanKunciMentah(baru, salt, ITERASI_PBKDF2);
      // Kunci data berubah, jadi jalur pemulihan harus dibungkus ulang dengan kode pemulihan baru.
      const pemulihanBaru = await buatPemulihan(hasil.mentah);
      const diperbarui: PengaturanAuth = {
        ...tersimpan,
        salt,
        iterasi: ITERASI_PBKDF2,
        verifier: hasil.verifier,
        panjang: baru.length,
        diperbarui: new Date().toISOString(),
        pemulihan: pemulihanBaru.pengaturan,
      };
      tulisPengaturanAuth(diperbarui);
      await gantiSemua(daftar, hasil.key);
      pasangSesi(diperbarui, hasil.key, {
        kode: pemulihanBaru.kode,
        kunciKode: pemulihanBaru.kunciPemulihan,
      });
      return true;
    },
    [kunci, pasangSesi],
  );

  const aturPasscodeBaru = useCallback(
    async (baru: string) => {
      const tersimpan = bacaPengaturanAuth();
      if (!tersimpan || !kunci) {
        setPesan("Buka aplikasi dulu sebelum membuat passcode baru.");
        return false;
      }
      let daftar: Transaction[];
      try {
        daftar = await listTransactions(kunci);
      } catch {
        setPesan("Data tidak bisa dibaca dengan kunci saat ini.");
        return false;
      }
      const salt = saltAcak();
      const hasil = await turunkanKunciMentah(baru, salt, ITERASI_PBKDF2);
      let pemulihan: PengaturanPemulihan | undefined = tersimpan.pemulihan;
      let kodeBaru: string | null = null;
      if (pemulihan && kunciKodeRef.current) {
        // Kode pemulihan yang sedang dipakai tetap berlaku: cuma bungkusannya yang diperbarui.
        pemulihan = await balutKembali(pemulihan, hasil.mentah, kunciKodeRef.current);
      } else {
        const dibuat = await buatPemulihan(hasil.mentah);
        pemulihan = dibuat.pengaturan;
        kodeBaru = dibuat.kode;
        kunciKodeRef.current = dibuat.kunciPemulihan;
      }
      const diperbarui: PengaturanAuth = {
        ...tersimpan,
        salt,
        iterasi: ITERASI_PBKDF2,
        verifier: hasil.verifier,
        panjang: baru.length,
        diperbarui: new Date().toISOString(),
        pemulihan,
      };
      tulisPengaturanAuth(diperbarui);
      await gantiSemua(daftar, hasil.key);
      pasangSesi(diperbarui, hasil.key, { kode: kodeBaru, lewatKode: false });
      return true;
    },
    [kunci, pasangSesi],
  );

  const buatKodePemulihanBaru = useCallback(
    async (passcode: string) => {
      const tersimpan = bacaPengaturanAuth();
      if (!tersimpan || !kunci) {
        setPesan("Buka kunci dulu sebelum membuat kode pemulihan.");
        return false;
      }
      const cek = await turunkanKunciMentah(passcode, tersimpan.salt, tersimpan.iterasi);
      if (!samaAman(cek.verifier, tersimpan.verifier)) {
        setPesan("Passcode salah.");
        return false;
      }
      const dibuat = await buatPemulihan(cek.mentah);
      const diperbarui: PengaturanAuth = {
        ...tersimpan,
        pemulihan: dibuat.pengaturan,
        diperbarui: new Date().toISOString(),
      };
      tulisPengaturanAuth(diperbarui);
      setPengaturan(diperbarui);
      kunciKodeRef.current = dibuat.kunciPemulihan;
      setKodePemulihanBaru(dibuat.kode);
      setPesan(null);
      return true;
    },
    [kunci],
  );

  const bukaDenganKodePemulihan = useCallback(
    async (kode: string) => {
      const tersimpan = bacaPengaturanAuth();
      if (!tersimpan?.pemulihan) {
        setPesan(
          "Browser ini tidak menyimpan jalur kode pemulihan. Pulihkan dari berkas cadangan .json, atau reset lalu mulai dari nol.",
        );
        return false;
      }
      const hasil = await bukaDenganKode(kode, tersimpan.pemulihan);
      if (!hasil.ok || !hasil.kunciData || !hasil.kunciPemulihan) {
        setPesan("Kode pemulihan salah. Periksa lagi 12 karakternya (bisa pakai tanda hubung).");
        return false;
      }
      // Perbaikan otomatis: passcode aktif tapi data masih bentuk terbuka -> enkripsi ulang.
      try {
        if (statusPenyimpanan() === "terbuka") {
          const daftar = await listTransactions(null);
          await gantiSemua(daftar, hasil.kunciData);
        }
      } catch {
        /* dibiarkan */
      }
      pasangSesi(tersimpan, hasil.kunciData, {
        kode: null,
        kunciKode: hasil.kunciPemulihan,
        lewatKode: true,
      });
      return true;
    },
    [pasangSesi],
  );

  const matikanPasscode = useCallback(
    async (passcode: string) => {
      const tersimpan = bacaPengaturanAuth();
      if (!tersimpan || !kunci) {
        setPesan("Buka kunci dulu sebelum mematikan passcode.");
        return false;
      }
      const cek = await turunkanKunciMentah(passcode, tersimpan.salt, tersimpan.iterasi);
      if (!samaAman(cek.verifier, tersimpan.verifier)) {
        setPesan("Passcode salah.");
        return false;
      }
      let daftar: Transaction[];
      try {
        daftar = await listTransactions(kunci);
      } catch {
        setPesan("Data tidak bisa dibaca dengan kunci saat ini.");
        return false;
      }
      await gantiSemua(daftar, null);
      hapusPengaturanAuth();
      kunciKodeRef.current = null;
      setKodePemulihanBaru(null);
      setMasukLewatKode(false);
      setPengaturan(null);
      setKunci(null);
      setStatus("belum-diatur");
      setPesan(null);
      return true;
    },
    [kunci],
  );

  const perbaruiPetunjuk = useCallback((petunjuk: string, menit: number) => {
    const tersimpan = bacaPengaturanAuth();
    if (!tersimpan) return;
    const baru: PengaturanAuth = {
      ...tersimpan,
      petunjuk: petunjuk.trim().slice(0, 80),
      kunciOtomatisMenit: menit,
      diperbarui: new Date().toISOString(),
    };
    tulisPengaturanAuth(baru);
    setPengaturan(baru);
  }, []);

  const lupakanSemua = useCallback(async () => {
    try {
      await kosongkanSemua(null);
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* abaikan */
    }
    hapusPengaturanAuth();
    kunciKodeRef.current = null;
    setKodePemulihanBaru(null);
    setMasukLewatKode(false);
    setPengaturan(null);
    setKunci(null);
    setStatus("belum-diatur");
    setPesan(null);
  }, []);

  /** Pulihkan dari berkas cadangan .json (dipakai di layar kunci maupun di dalam aplikasi). */
  const pulihkanCadangan = useCallback(
    async (data: Transaction[]) => {
      const bersih = normalkanDaftar(data);
      try {
        await gantiSemua(bersih, kunci);
        if (!kunci) {
          hapusPengaturanAuth();
          setPengaturan(null);
          setStatus("belum-diatur");
        }
        setPesan(null);
        return true;
      } catch {
        setPesan("Gagal memulihkan data dari berkas cadangan.");
        return false;
      }
    },
    [kunci],
  );

  const lanjutTanpaPasscode = useCallback(() => {
    setKunci(null);
    setPengaturan(null);
    setStatus("terbuka");
  }, []);

  const bersihkanPesan = useCallback(() => setPesan(null), []);
  const konfirmasiKodePemulihan = useCallback(() => setKodePemulihanBaru(null), []);

  const nilai = useMemo<NilaiAuth>(
    () => ({
      status,
      kunci,
      pengaturan,
      pesan,
      kriptoTersedia,
      kodePemulihanBaru,
      masukLewatKode,
      punyaPemulihan: Boolean(pengaturan?.pemulihan),
      aturPasscode,
      buka,
      kunciSekarang,
      ubahPasscode,
      matikanPasscode,
      perbaruiPetunjuk,
      lupakanSemua,
      pulihkanCadangan,
      lanjutTanpaPasscode,
      bersihkanPesan,
      bukaDenganKodePemulihan,
      aturPasscodeBaru,
      buatKodePemulihanBaru,
      konfirmasiKodePemulihan,
    }),
    [
      status,
      kunci,
      pengaturan,
      pesan,
      kriptoTersedia,
      kodePemulihanBaru,
      masukLewatKode,
      aturPasscode,
      buka,
      kunciSekarang,
      ubahPasscode,
      matikanPasscode,
      perbaruiPetunjuk,
      lupakanSemua,
      pulihkanCadangan,
      lanjutTanpaPasscode,
      bersihkanPesan,
      bukaDenganKodePemulihan,
      aturPasscodeBaru,
      buatKodePemulihanBaru,
      konfirmasiKodePemulihan,
    ],
  );

  return <KonteksAuth.Provider value={nilai}>{children}</KonteksAuth.Provider>;
}

export function useAuth(): NilaiAuth {
  const nilai = useContext(KonteksAuth);
  if (!nilai) throw new Error("useAuth harus dipakai di dalam AuthProvider.");
  return nilai;
}
