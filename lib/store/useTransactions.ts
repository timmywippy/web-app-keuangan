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
} from "../storage/localStore";

export interface PakaiTransaksi {
  transactions: Transaction[];
  siap: boolean;
  error: string | null;
  simpan: (input: TransactionInput, id?: string) => Promise<void>;
  hapus: (id: string) => Promise<void>;
  isiContoh: () => Promise<void>;
  kosongkan: () => Promise<void>;
}

/** Hook tunggal sebagai "otak" data: UI cukup memakai hook ini. */
export function useTransactions(): PakaiTransaksi {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [siap, setSiap] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let aktif = true;
    (async () => {
      try {
        if (!penyimpananTersedia()) {
          if (aktif) {
            setError(
              "Penyimpanan browser tidak bisa dipakai (mode privat?). Data hanya bertahan selama tab terbuka.",
            );
          }
        }
        const daftar = await listTransactions();
        if (aktif) setTransactions(daftar);
      } catch {
        if (aktif) setError("Gagal membaca data lokal di browser ini.");
      } finally {
        if (aktif) setSiap(true);
      }
    })();
    return () => {
      aktif = false;
    };
  }, []);

  const simpan = useCallback(async (input: TransactionInput, id?: string) => {
    try {
      const daftar = await simpanTransaksi({ ...input, ...(id ? { id } : {}) });
      setTransactions(daftar);
      setError(null);
    } catch {
      setError("Gagal menyimpan transaksi. Coba lagi.");
    }
  }, []);

  const hapus = useCallback(async (id: string) => {
    try {
      setTransactions(await hapusTransaksi(id));
      setError(null);
    } catch {
      setError("Gagal menghapus transaksi. Coba lagi.");
    }
  }, []);

  const isiContoh = useCallback(async () => {
    try {
      const data = contohTransaksi().map((item) => buatTransaksi(item));
      setTransactions(await gantiSemua(data));
      setError(null);
    } catch {
      setError("Gagal mengisi contoh data.");
    }
  }, []);

  const kosongkan = useCallback(async () => {
    try {
      setTransactions(await kosongkanSemua());
      setError(null);
    } catch {
      setError("Gagal mengosongkan data.");
    }
  }, []);

  return { transactions, siap, error, simpan, hapus, isiContoh, kosongkan };
}
