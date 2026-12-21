import React, { Suspense } from "react";
import Membership from "@/features/care-company/membership/components/Membership";

export default function MembershipPage() {
  return (
    <Suspense fallback={null}>
      <Membership />
    </Suspense>
  );
}
