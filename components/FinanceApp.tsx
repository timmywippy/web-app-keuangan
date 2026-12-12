"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Book, Transaction, TransactionInput, TxType } from "@/lib/types";
import { BOOKS, BOOK_LABEL, TYPE_LABEL } from "@/lib/types";
import { daftarBulan, FILTER_AWAL, ringkas, terapkanFilter, urutTampilan } from "@/lib/summary";
import { formatBulan, formatRupiah, geserHari, todayISO } from "@/lib/format";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTransactions } from "@/lib/store/useTransactions";
import { unduhCadanganJson } from "@/lib/export/exporters";
import {
  bacaStatusCadangan,
  catatCadangan,
  cekPengingatCadangan,
  tundaPengingat,
  type StatusCadangan,
} from "@/lib/cadangan/pengingat";
import { useToast } from "@/lib/ui/toast";
import HeroSaldo from "./HeroSaldo";
import BalanceCards from "./BalanceCards";
import TransactionForm from "./TransactionForm";
import TransactionTimeline from "./TransactionTimeline";
import TransactionTable from "./TransactionTable";
import ExportPanel from "./ExportPanel";
import KeamananPanel from "./KeamananPanel";
import PengingatCadangan from "./PengingatCadangan";
import ThemeToggle from "./ThemeToggle";

type FilterBuku = Book | "semua";
type FilterTipe = TxType | "semua";
type Tampilan = "garis" | "tabel";

/** Arus bersih harian 7 hari terakhir, untuk grafik batang mini di notifikasi. */
function sparkHarian(transactions: Transaction[]): number[] {
  const hariIni = todayISO();
  const hasil: number[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const tanggal = geserHari(hariIni, -i);
    let net = 0;
    for (const tx of transactions) {
      if (tx.date !== tanggal) continue;
      net += tx.type === "masuk" ? tx.amount : -tx.amount;
    }
    hasil.push(net);
  }
  return hasil;
}

export default function FinanceApp() {
  const { kunci, pengaturan, kunciSekarang } = useAuth();
  const { pesan } = useToast();
  const {
    transactions,
    siap,
    error,
    simpan,
    hapus,
    isiContoh,
    kosongkan,
    gantiDariCadangan,
    bersihkanError,
  } = useTransactions(kunci, true);

  const [editing, setEditing] = useState<Transaction | null>(null);
  const [filterBuku, setFilterBuku] = useState<FilterBuku>(FILTER_AWAL.book);
  const [filterTipe, setFilterTipe] = useState<FilterTipe>(FILTER_AWAL.type);
  const [filterBulan, setFilterBulan] = useState<string>(FILTER_AWAL.bulan);
  const [cari, setCari] = useState<string>("");
  const [tampilan, setTampilan] = useState<Tampilan>("garis");
  const [statusCadangan, setStatusCadangan] = useState<StatusCadangan | null>(null);

  const ringkasan = useMemo(() => ringkas(transactions), [transactions]);
  const bulanTersedia = useMemo(() => daftarBulan(transactions), [transactions]);
  const spark = useMemo(() => sparkHarian(transactions), [transactions]);
  const tampil = useMemo(
    () =>
      urutTampilan(
        terapkanFilter(transactions, {
          book: filterBuku,
          type: filterTipe,
          bulan: filterBulan,
          cari,
        }),
      ),
    [transactions, filterBuku, filterTipe, filterBulan, cari],
  );

  const tanganiSimpan = useCallback(
    async (input: TransactionInput, id?: string) => {
      await simpan(input, id);
      pesan(id ? "Transaksi diperbarui" : "Transaksi ditambahkan", {
        nada: "sukses",
        detail: formatRupiah(input.amount),
        spark,
      });
    },
    [pesan, simpan, spark],
  );

  // Pengingat cadangan dibaca setelah komponen hidup di browser (bukan saat prerender),
  // supaya tidak ada ketidakcocokan tampilan.
  useEffect(() => {
    setStatusCadangan(bacaStatusCadangan());
  }, []);

  const infoCadangan = useMemo(
    () =>
      statusCadangan
        ? cekPengingatCadangan(statusCadangan, transactions.length)
        : { tampil: false, terlambat: false, judul: "", pesan: "" },
    [statusCadangan, transactions.length],
  );

  const tanganiCadanganEkspor = useCallback((jumlah: number) => {
    setStatusCadangan(catatCadangan(jumlah));
  }, []);

  const tanganiEksporCadangan = useCallback(() => {
    if (transactions.length === 0) return;
    try {
      unduhCadanganJson(transactions);
      setStatusCadangan(catatCadangan(transactions.length));
      pesan("Cadangan .json dibuat", { nada: "info", detail: "bisnis + pribadi" });
    } catch {
      pesan("Gagal membuat cadangan", { nada: "bahaya" });
    }
  }, [transactions, pesan]);

  const tanganiTundaCadangan = useCallback(() => {
    setStatusCadangan(tundaPengingat());
    pesan("Pengingat cadangan ditunda", { nada: "info", detail: "7 hari" });
  }, [pesan]);

  const tanganiIsiContoh = useCallback(async () => {
    await isiContoh();
    pesan("Contoh data diisi", { nada: "info", detail: "siap dicoba" });
  }, [isiContoh, pesan]);

  const tanganiKosongkan = useCallback(async () => {
    await kosongkan();
  }, [kosongkan]);

  const tanganiPulihkan = useCallback(
    async (data: Transaction[]) => {
      const berhasil = await gantiDariCadangan(data);
      if (berhasil) setEditing(null);
      return berhasil;
    },
    [gantiDariCadangan],
  );

  async function tanganiHapus(tx: Transaction) {
    const setuju = window.confirm(
      `Hapus transaksi "${tx.category}" sebesar Rp ${tx.amount.toLocaleString("id-ID")}?`,
    );
    if (!setuju) return;
    await hapus(tx.id);
    if (editing?.id === tx.id) setEditing(null);
    pesan("Transaksi dihapus", { nada: "peringatan", detail: tx.category, spark });
  }

  const adaFilter =
    filterBuku !== "semua" || filterTipe !== "semua" || filterBulan !== "semua" || cari.trim() !== "";

  return (
    <div className="min-h-screen pb-14">
      <header
        className="sticky top-0 z-30 border-b backdrop-blur"
        style={{ borderColor: "var(--border)", background: "color-mix(in srgb, var(--bg) 82%, transparent)" }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl text-white"
              style={{ background: "linear-gradient(135deg,#6d68ff,#35d399)" }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                <path d="M5 16V11M10 16V7M15 16V12M20 16V9" />
              </svg>
            </span>
            <div>
              <p className="text-sm font-semibold leading-tight tracking-tight">
                Keuangan Bisnis &amp; Pribadi
              </p>
              <p className="text-[11px] teks-muted">
                {pengaturan ? "Terkunci passcode · data lokal" : "Data lokal di browser ini"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {pengaturan ? (
              <button
                type="button"
                className="tombol-garis"
                onClick={() => {
                  kunciSekarang();
                  pesan("Aplikasi dikunci", { nada: "info" });
                }}
              >
                <svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="4.5" y="9" width="11" height="7.5" rx="2" />
                  <path d="M7.2 9V7a2.8 2.8 0 015.6 0v2" />
                </svg>
                Kunci
              </button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 px-4 pt-4 sm:px-6 sm:pt-6">
        {error ? (
          <div
            className="flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs"
            style={{ background: "var(--waspada-lembut)", color: "var(--waspada)" }}
          >
            <span>{error}</span>
            <button type="button" className="shrink-0 underline" onClick={bersihkanError}>
              tutup
            </button>
          </div>
        ) : null}

        <HeroSaldo
          ringkasan={ringkasan}
          transactions={transactions}
          terenkripsi={Boolean(pengaturan)}
        />

        <BalanceCards ringkasan={ringkasan} />

        {infoCadangan.tampil ? (
          <PengingatCadangan
            info={infoCadangan}
            onEkspor={tanganiEksporCadangan}
            onTunda={tanganiTundaCadangan}
          />
        ) : null}

        <div className="grid gap-4 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-4">
            <TransactionForm
              editing={editing}
              onSimpan={tanganiSimpan}
              onBatal={() => setEditing(null)}
            />
            <ExportPanel
              semua={transactions}
              tampil={tampil}
              onIsiContoh={tanganiIsiContoh}
              onKosongkan={tanganiKosongkan}
              onPulihkan={tanganiPulihkan}
              onCadanganEkspor={tanganiCadanganEkspor}
            />
            <KeamananPanel />
          </div>

          <div className="space-y-4">
            <section className="kartu p-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFilterBuku("semua")}
                  className={`pil ${filterBuku === "semua" ? "pil-aktif" : "pil-netral"}`}
                >
                  Semua buku
                </button>
                {BOOKS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setFilterBuku(item)}
                    className={`pil ${filterBuku === item ? "pil-aktif" : "pil-netral"}`}
                  >
                    {BOOK_LABEL[item]}
                  </button>
                ))}

                <span className="mx-0.5 hidden h-5 w-px sm:block" style={{ background: "var(--border)" }} />

                <select
                  value={filterTipe}
                  onChange={(event) => setFilterTipe(event.target.value as FilterTipe)}
                  className="kolom-pilih"
                >
                  <option value="semua">Semua tipe</option>
                  <option value="masuk">{TYPE_LABEL.masuk}</option>
                  <option value="keluar">{TYPE_LABEL.keluar}</option>
                </select>

                <select
                  value={filterBulan}
                  onChange={(event) => setFilterBulan(event.target.value)}
                  className="kolom-pilih"
                >
                  <option value="semua">Semua bulan</option>
                  {bulanTersedia.map((bulan) => (
                    <option key={bulan} value={bulan}>
                      {formatBulan(bulan)}
                    </option>
                  ))}
                </select>

                <input
                  type="search"
                  value={cari}
                  onChange={(event) => setCari(event.target.value)}
                  placeholder="Cari kategori atau catatan…"
                  className="kolom-input min-w-[9rem] flex-1"
                />

                <div
                  className="flex gap-1 rounded-xl border p-1"
                  style={{ borderColor: "var(--border)", background: "var(--surface-2)" }}
                >
                  {(
                    [
                      { nilai: "garis", label: "Garis waktu" },
                      { nilai: "tabel", label: "Tabel" },
                    ] as { nilai: Tampilan; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.nilai}
                      type="button"
                      onClick={() => setTampilan(item.nilai)}
                      className="rounded-lg px-2.5 py-1 text-[11px] font-semibold transition"
                      style={
                        tampilan === item.nilai
                          ? { background: "var(--text)", color: "var(--bg)" }
                          : { color: "var(--text-lembut)" }
                      }
                      aria-pressed={tampilan === item.nilai}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {adaFilter ? (
                  <button
                    type="button"
                    className="tombol-halus"
                    onClick={() => {
                      setFilterBuku(FILTER_AWAL.book);
                      setFilterTipe(FILTER_AWAL.type);
                      setFilterBulan(FILTER_AWAL.bulan);
                      setCari("");
                    }}
                  >
                    Reset filter
                  </button>
                ) : null}
              </div>
            </section>

            {!siap ? (
              <div className="kartu p-10 text-center">
                <span className="animasi-denyut text-xs teks-muted">Membaca data lokal…</span>
              </div>
            ) : tampilan === "garis" ? (
              <TransactionTimeline
                transactions={tampil}
                totalData={transactions.length}
                onUbah={(tx) => {
                  setEditing(tx);
                  if (typeof window !== "undefined") {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                onHapus={tanganiHapus}
              />
            ) : transactions.length === 0 || tampil.length === 0 ? (
              <TransactionTimeline
                transactions={tampil}
                totalData={transactions.length}
                onUbah={setEditing}
                onHapus={tanganiHapus}
              />
            ) : (
              <TransactionTable
                transactions={tampil}
                totalData={transactions.length}
                onUbah={(tx) => {
                  setEditing(tx);
                  if (typeof window !== "undefined") {
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }
                }}
                onHapus={tanganiHapus}
              />
            )}
          </div>
        </div>

        <footer className="pt-4 text-center text-[11px] teks-muted">
          Local-first: semua catatan tersimpan di browser ini, tidak dikirim ke mana pun. Ekspor
          rutin untuk cadangan.
        </footer>
      </main>
    </div>
  );
}
