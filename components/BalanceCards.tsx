import type { Ringkasan } from "@/lib/summary";
import { formatRupiah } from "@/lib/format";

interface Props {
  ringkasan: Ringkasan;
}

function Baris({ label, nilai, warna }: { label: string; nilai: number; warna: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={warna}>{formatRupiah(nilai)}</span>
    </div>
  );
}

export default function BalanceCards({ ringkasan }: Props) {
  const kartu = [
    {
      judul: "Saldo Bisnis",
      saldo: ringkasan.perBuku.bisnis.saldo,
      masuk: ringkasan.perBuku.bisnis.masuk,
      keluar: ringkasan.perBuku.bisnis.keluar,
      jumlah: ringkasan.perBuku.bisnis.jumlah,
      aksen: "border-t-sky-500",
    },
    {
      judul: "Saldo Pribadi",
      saldo: ringkasan.perBuku.pribadi.saldo,
      masuk: ringkasan.perBuku.pribadi.masuk,
      keluar: ringkasan.perBuku.pribadi.keluar,
      jumlah: ringkasan.perBuku.pribadi.jumlah,
      aksen: "border-t-violet-500",
    },
    {
      judul: "Total Gabungan",
      saldo: ringkasan.total.saldo,
      masuk: ringkasan.total.masuk,
      keluar: ringkasan.total.keluar,
      jumlah: ringkasan.total.jumlah,
      aksen: "border-t-emerald-500",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {kartu.map((item) => (
        <section
          key={item.judul}
          className={`rounded-xl border border-slate-200 border-t-4 bg-white p-4 shadow-sm ${item.aksen}`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {item.judul}
          </p>
          <p
            className={`mt-2 text-2xl font-bold ${
              item.saldo < 0 ? "text-rose-600" : "text-slate-900"
            }`}
          >
            {formatRupiah(item.saldo)}
          </p>
          <p className="mt-1 text-xs text-slate-400">{item.jumlah} transaksi</p>
          <div className="mt-3 space-y-1 border-t border-slate-100 pt-3">
            <Baris label="Masuk" nilai={item.masuk} warna="font-medium text-emerald-600" />
            <Baris label="Keluar" nilai={item.keluar} warna="font-medium text-rose-600" />
          </div>
        </section>
      ))}
    </div>
  );
}
