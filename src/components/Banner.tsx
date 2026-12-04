export function Banner({ tone = "acko" }: { tone?: "acko" | "shop" }) {
  return (
    <p
      className={`font-mono text-[10px] uppercase tracking-[0.16em] ${
        tone === "shop" ? "text-[#a39e92]" : "text-[#9a98a8]"
      }`}
    >
      Prototype · synthetic data · not an IRDAI-filed policy
    </p>
  );
}
