import Link from "next/link";
import { Brand } from "@/components/Brand";

/** Giriş gerektirmeyen sözleşme/politika sayfalarının üst çubuğu */
export function LegalHeader() {
  return (
    <header className="border-b bg-white print:hidden">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" aria-label="Ana sayfa">
          <Brand size={36} />
        </Link>
        <Link href="/sozlesmeler" className="text-right text-sm text-emerald-700 underline-offset-2 hover:underline">
          Tüm sözleşmeler ve politikalar
        </Link>
      </div>
    </header>
  );
}
