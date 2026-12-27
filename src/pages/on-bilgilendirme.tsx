import { LegalPage } from "@/components/legal/LegalPage";
import { buildPreInfoDoc } from "@/lib/legalContracts";

export default function PreInfoPage() {
  return <LegalPage build={buildPreInfoDoc} printable />;
}
