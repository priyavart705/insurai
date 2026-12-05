import { Suspense } from "react";
import { Stage } from "@/components/Stage";

export const metadata = {
  title: "The hole",
};

export default function PainPage() {
  return (
    <Suspense fallback={null}>
      <Stage deck="pain" />
    </Suspense>
  );
}
