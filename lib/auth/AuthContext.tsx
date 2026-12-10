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
  turunkanKunci,
  webCryptoTersedia,
} from "./crypto";
import {
  bacaPengaturanAuth,
  hapusPengaturanAuth,
  tulisPengaturanAuth,
  type PengaturanAuth,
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
}

const KonteksAuth = createContext<NilaiAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<StatusAuth>("memuat");
  const [kunci, setKunci] = useState<CryptoKey | null>(null);
  const [pengaturan, setPengaturan] = useState<PengaturanAuth | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const kriptoTersedia = useMemo(() => webCryptoTersedia(), []);
  const terakhirAktif = useRef<number>(Date.now());

  // 1. Tentukan keadaan awal:t belum diatur, terkunci, atau ada data terkunci tanpa pengaturan.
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

  const aturPasscode = useCallback(
    async (passcode: string, opsi: OpsiAturPasscode) => {
      if (!kriptoTersedia) throw new Error("Web Crypto tidak tersedia.");
      const salt = saltAcak();
      const { key, verifier } = await turunkanKunci(passcode, salt, ITERASI_PBKDF2);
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

      terakhirAktif.current = Date.now();
      setPengaturan(baru);
      setKunci(key);
      setStatus("terbuka");
      setPesan(null);
    },
    [kriptoTersedia],
  );

  const buka = useCallback(async (passcode: string) => {
    const tersimpan = bacaPengaturanAuth();
    if (!tersimpan) {
      setPesan("Pengaturan passcode tidak ditemukan di browser ini.");
      return false;
    }
    let hasil;
    try {
      hasil = await turunkanKunci(passcode, tersimpan.salt, tersimpan.iterasi);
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

    terakhirAktif.current = Date.now();
    setKunci(hasil.key);
    setPengaturan(tersimpan);
    setStatus("terbuka");
    setPesan(null);
    return true;
  }, []);

  const kunciSekarang = useCallback(() => {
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
      const cek = await turunkanKunci(lama, tersimpan.salt, tersimpan.iterasi);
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
      const hasil = await turunkanKunci(baru, salt, ITERASI_PBKDF2);
      const diperbarui: PengaturanAuth = {
        ...tersimpan,
        salt,
        iterasi: ITERASI_PBKDF2,
        verifier: hasil.verifier,
        panjang: baru.length,
        diperbarui: new Date().toISOString(),
      };
      tulisPengaturanAuth(diperbarui);
      await gantiSemua(daftar, hasil.key);
      terakhirAktif.current = Date.now();
      setPengaturan(diperbarui);
      setKunci(hasil.key);
      setPesan(null);
      return true;
    },
    [kunci],
  );

  const matikanPasscode = useCallback(
    async (passcode: string) => {
      const tersimpan = bacaPengaturanAuth();
      if (!tersimpan || !kunci) {
        setPesan("Buka kunci dulu sebelum mematikan passcode.");
        return false;
      }
      const cek = await turunkanKunci(passcode, tersimpan.salt, tersimpan.iterasi);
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

  const nilai = useMemo<NilaiAuth>(
    () => ({
      status,
      kunci,
      pengaturan,
      pesan,
      kriptoTersedia,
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
    }),
    [
      status,
      kunci,
      pengaturan,
      pesan,
      kriptoTersedia,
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
    ],
  );

  return <KonteksAuth.Provider value={nilai}>{children}</KonteksAuth.Provider>;
}

export function useAuth(): NilaiAuth {
  const nilai = useContext(KonteksAuth);
  if (!nilai) throw new Error("useAuth harus dipakai di dalam AuthProvider.");
  return nilai;
}
