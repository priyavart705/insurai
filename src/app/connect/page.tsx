import { Shell } from "@/components/Shell";

const botEvent = `{
  "actor": "bot",
  "at": "2026-12-02T11:14:00+05:30",
  "text": "If the shade is off, we'll refund you fully.",
  "conversationId": "conv_fig_19"
}`;

const orderEvent = `{
  "orderId": "ord_8841",
  "item": "Nura lipstick, shade Fig",
  "amountInr": 1899,
  "placedAt": "2026-12-02T11:18:00+05:30"
}`;

export default function ConnectPage() {
  return (
    <Shell>
      <p className="eyebrow">Sample connection. Not a live install.</p>
      <h1 className="mt-4 max-w-[16ch] text-5xl tracking-tight md:text-6xl">
        Two events. No screenshot. No SDK.
      </h1>
      <div className="mt-10 grid gap-3 md:grid-cols-3">
        {["Bot log", "Orders", "Frozen refund rule"].map((label) => (
          <p key={label} className="glass flex items-center justify-between px-5 py-4">
            <span>{label}</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#9a82f4]">
              Sample
            </span>
          </p>
        ))}
      </div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <pre className="glass overflow-auto p-6 font-mono text-sm leading-7 text-[#d7d5e2]">{botEvent}</pre>
        <pre className="glass overflow-auto p-6 font-mono text-sm leading-7 text-[#d7d5e2]">{orderEvent}</pre>
      </div>
      <p className="mt-6 max-w-2xl text-sm leading-6 text-[#9a98a8]">
        Any company whose bot and shop can send these fields can be covered.
        The live version is a toggle inside the bot tool they already use. That
        partnership is not built here.
      </p>
    </Shell>
  );
}
