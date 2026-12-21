import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MembershipView } from "@/features/website/Membership/components/MembershipView";

// Membership prices are not public: they are shown inside a signed-in account,
// filtered to the plans for that account type.
const ROLE_AUDIENCE: Record<string, string> = {
  care_company: "care_company",
  agency: "agency",
  carer: "carer",
  supplier: "supplier",
  service_provider: "service_provider",
};

export default async function MembershipPage() {
  const store = await cookies();
  const token = store.get("bedders_access_token")?.value;
  if (!token) {
    const message = encodeURIComponent("Please sign in to see membership plans for your account.");
    redirect(`/login?redirect=${encodeURIComponent("/membership")}&reason=membership&message=${message}`);
  }
  const role = store.get("bedders_role")?.value || "";
  return <MembershipView audience={ROLE_AUDIENCE[role]} />;
}
