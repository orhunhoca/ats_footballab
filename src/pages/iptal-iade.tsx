import { LegalPage } from "@/components/legal/LegalPage";
import { buildRefundDoc } from "@/lib/legalContracts";

export default function RefundPage() {
  return <LegalPage build={buildRefundDoc} printable />;
}
