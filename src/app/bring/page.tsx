import { Suspense } from "react";
import { Stage } from "@/components/Stage";

export const metadata = {
  title: "InsurAI",
};

export default function BringPage() {
  return (
    <Suspense fallback={null}>
      <Stage deck="bring" />
    </Suspense>
  );
}
