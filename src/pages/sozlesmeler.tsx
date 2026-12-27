import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";
import { LegalHeader } from "@/components/legal/LegalHeader";
import { LEGAL_PAGES } from "@/lib/legalContracts";
import { companyService, type PublicCompanyInfo } from "@/services/companyService";

/** Tüm hukuki metinler + okulun iletişim bilgileri (giriş gerektirmez; her sayfanın altından bağlantı verilir) */
export default function ContractsPage() {
  const [company, setCompany] = useState<PublicCompanyInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    companyService.getPublicInfo().then((info) => !cancelled && setCompany(info));
    return () => {
      cancelled = true;
    };
  }, []);

  const rows: [string, string | null | undefined][] = [
    ["Unvan", company?.legal_name],
    ["İşletme / marka adı", company?.business_name],
    ["Vergi dairesi / no", [company?.tax_office, company?.tax_number].filter(Boolean).join(" / ")],
    ["MERSİS no", company?.mersis_no],
    ["Adres", company?.address],
    ["Telefon", company?.phone],
    ["E-posta", company?.email],
    ["KEP adresi", company?.kep_address],
    ["Web sitesi", company?.website],
  ];
  const filled = rows.filter(([, v]) => v?.trim());

  return (
    <>
      <Head>
        <title>Sözleşmeler ve Politikalar - FootbalLab</title>
      </Head>
      <div className="min-h-screen bg-gray-50">
        <LegalHeader />
        <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Sözleşmeler ve Politikalar</h1>
          <p className="mt-2 text-gray-700">Kayıt, ödeme, iade ve kişisel verilerinizle ilgili tüm metinler.</p>

          <ul className="mt-6 divide-y rounded-lg border bg-white">
            {LEGAL_PAGES.map((page) => (
              <li key={page.href}>
                <Link href={page.href} className="flex items-center gap-3 p-4 hover:bg-gray-50">
                  <FileText className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-gray-900">{page.title}</span>
                    <span className="block text-sm text-gray-600">{page.description}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-gray-400" />
                </Link>
              </li>
            ))}
          </ul>

          <h2 id="iletisim" className="mb-3 mt-8 text-lg font-semibold text-gray-900">İletişim ve Şirket Bilgileri</h2>
          {filled.length > 0 ? (
            <dl className="divide-y rounded-lg border bg-white px-4">
              {filled.map(([label, value]) => (
                <div key={label} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr]">
                  <dt className="text-sm text-gray-600">{label}</dt>
                  <dd className="break-words text-gray-900">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            company && <p className="rounded-lg border bg-white p-4 text-sm text-gray-600">Şirket bilgileri henüz girilmedi.</p>
          )}
        </main>
      </div>
    </>
  );
}
