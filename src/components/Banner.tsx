export function Banner({ tone = "acko" }: { tone?: "acko" | "shop" | "paper" }) {
  return (
    <p
      className={`font-mono text-[10px] uppercase tracking-[0.16em] ${
        tone === "paper" ? "text-[#666]" : tone === "shop" ? "text-[#a39e92]" : "text-[#9a98a8]"
      }`}
    >
      Prototype · synthetic data · no insurance issued or money paid · not an IRDAI-filed policy
    </p>
  );
}
