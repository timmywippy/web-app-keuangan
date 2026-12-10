"use client";

import { useCallback, useEffect, useState } from "react";
import type { Transaction, TransactionInput } from "../types";
import { contohTransaksi } from "../sample-data";
import {
  buatTransaksi,
  gantiSemua,
  hapusTransaksi,
  kosongkanSemua,
  listTransactions,
  penyimpananTersedia,
  simpanTransaksi,
  type KunciData,
} from "../storage/localStore";
import { GALAT_DEKRIPSI } from "../storage/localStore";

export interface PakaiTransaksi {
  transactions: Transaction[];
  siap: boolean;
  error: string | null;
  simpan: (input: TransactionInput, id?: string) => Promise<void>;
  hapus: (id: string) => Promise<void>;
  isiContoh: () => Promise<void>;
  kosongkan: () => Promise<void>;
  gantiDariCadangan: (transactions: Transaction[]) => Promise<boolean>;
  bersihkanError: () => void;
}

function pesanError(err: unknown): string {
  const kode = err instanceof Error ? err.message : "";
  if (kode === GALAT_DEKRIPSI) {
    return "Data terenkripsi tidak bisa dibuka. Kunci sekarang lalu buka lagi dengan passcode yang benar, atau pulihkan dari berkas cadangan .json.";
  }
  return "Gagal membaca data lokal di browser ini.";
}

/**
 * Hook tunggal sebagai "otak" data: UI cukup memakai hook ini.
 * Data baru dibaca ulang setiap kali `kunci`/`siapBaca` berubah (mis. setelah kunci dibuka).
 */
export function useTransactions(kunci: KunciData, siapBaca: boolean): PakaiTransaksi {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [siap, setSiap] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let aktif = true;
    if (!siapBaca) {
      setTransactions([]);
      setSiap(false);
      return () => {
        aktif = false;
      };
    }

    setSiap(false);
    (async () => {
      try {
        if (!penyimpananTersedia()) {
          if (aktif) {
            setError(
              "Penyimpanan browser tidak bisa dipakai (mode privat?). Data hanya bertahan selama tab terbuka.",
            );
          }
        }
        const daftar = await listTransactions(kunci);
        if (aktif) setTransactions(daftar);
      } catch (err) {
        if (aktif) setError(pesanError(err));
      } finally {
        if (aktif) setSiap(true);
      }
    })();
    return () => {
      aktif = false;
    };
  }, [kunci, siapBaca]);

  const simpan = useCallback(
    async (input: TransactionInput, id?: string) => {
      try {
        const daftar = await simpanTransaksi({ ...input, ...(id ? { id } : {}) }, kunci);
        setTransactions(daftar);
        setError(null);
      } catch {
        setError("Gagal menyimpan transaksi. Coba lagi.");
      }
    },
    [kunci],
  );

  const hapus = useCallback(
    async (id: string) => {
      try {
        setTransactions(await hapusTransaksi(id, kunci));
        setError(null);
      } catch {
        setError("Gagal menghapus transaksi. Coba lagi.");
      }
    },
    [kunci],
  );

  const isiContoh = useCallback(async () => {
    try {
      const data = contohTransaksi().map((item) => buatTransaksi(item));
      setTransactions(await gantiSemua(data, kunci));
      setError(null);
    } catch {
      setError("Gagal mengisi contoh data.");
    }
  }, [kunci]);

  const kosongkan = useCallback(async () => {
    try {
      setTransactions(await kosongkanSemua(kunci));
      setError(null);
    } catch {
      setError("Gagal mengosongkan data.");
    }
  }, [kunci]);

  const gantiDariCadangan = useCallback(
    async (data: Transaction[]) => {
      try {
        setTransactions(await gantiSemua(data, kunci));
        setError(null);
        return true;
      } catch {
        setError("Gagal memulihkan data dari berkas cadangan.");
        return false;
      }
    },
    [kunci],
  );

  const bersihkanError = useCallback(() => setError(null), []);

  return {
    transactions,
    siap,
    error,
    simpan,
    hapus,
    isiContoh,
    kosongkan,
    gantiDariCadangan,
    bersihkanError,
  };
}
