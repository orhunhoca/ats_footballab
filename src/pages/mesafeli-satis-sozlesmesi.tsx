import { LegalPage } from "@/components/legal/LegalPage";
import { buildDistanceContractDoc } from "@/lib/legalContracts";

export default function DistanceContractPage() {
  return <LegalPage build={buildDistanceContractDoc} printable />;
}
