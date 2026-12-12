"use client";

import { AuthProvider, useAuth } from "@/lib/auth/AuthContext";
import { ToastProvider } from "@/lib/ui/toast";
import LockScreen from "./LockScreen";
import FinanceApp from "./FinanceApp";
import KodePemulihanDialog from "./KodePemulihanDialog";

function Isi() {
  const { status, kodePemulihanBaru, konfirmasiKodePemulihan } = useAuth();

  if (status === "memuat") {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <span className="animasi-denyut text-xs teks-muted">Menyiapkan aplikasi…</span>
      </main>
    );
  }

  // Kode pemulihan baru menutup layar lain sampai pengguna mengaku sudah menyimpannya:
  // aplikasi hanya menyimpan verifiernya, jadi kode ini benar-benar sekali tampil.
  if (kodePemulihanBaru) {
    return <KodePemulihanDialog kode={kodePemulihanBaru} onSelesai={konfirmasiKodePemulihan} />;
  }

  if (status === "terbuka") return <FinanceApp />;
  return <LockScreen />;
}

/**
 * Gerbang auth: satu tempat untuk menentukan apakah pengguna melihat layar kunci,
 * layar passcode awal, atau aplikasi keuangan itu sendiri.
 */
export default function AuthGate() {
  return (
    <ToastProvider>
      <AuthProvider>
        <Isi />
      </AuthProvider>
    </ToastProvider>
  );
}
