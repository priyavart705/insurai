import { Suspense } from "react";
import { ClaimStage } from "@/components/ClaimStage";

export default function ClaimPage() {
  return (
    <Suspense fallback={<p className="p-8 text-[#9a98a8]">Opening the claim.</p>}>
      <ClaimStage />
    </Suspense>
  );
}
