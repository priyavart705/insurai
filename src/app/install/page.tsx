import Link from "next/link";
import { RoomMark } from "@/components/Rooms";
import { Shell } from "@/components/Shell";

const doors = [
  {
    n: "Door one",
    title: "The bot tool posts each line.",
    path: "POST /api/events/bot",
    fields: "conversationId, customerKey, sku, message.id, message.at, message.from, message.text, message.actor",
  },
  {
    n: "Door two",
    title: "The shop posts the order.",
    path: "POST /api/events/order",
    fields: "orderId, customerKey, item, amountInr, placedAt",
  },
  {
    n: "Door three",
    title: "The shop posts the refund it actually paid.",
    path: "POST /api/events/refund",
    fields: "orderId, customerKey, amountInr, requestedAt, paidAt, note",
  },
];

export default function InstallPage() {
  return (
    <Shell>
      <RoomMark href="/install" />
      <h1 className="max-w-[14ch] text-5xl tracking-tight md:text-7xl">
        Not an SDK. Three notes.
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-8 text-[#d7d5e2]">
        They already have a bot and a shop. We do not ask them to rewrite
        either. Each tool posts the note it already has, the moment it happens.
        We decide. They do not. An order alone is not a loss. The refund is.
      </p>
      <ol className="mt-10 space-y-3">
        {doors.map((door) => (
          <li key={door.path} className="glass p-6">
            <p className="eyebrow">{door.n}</p>
            <p className="mt-3 text-2xl tracking-tight">{door.title}</p>
            <p className="mt-3 font-mono text-sm text-[#9a82f4]">{door.path}</p>
            <p className="mt-2 text-sm leading-6 text-[#9a98a8]">{door.fields}</p>
          </li>
        ))}
      </ol>
      <p className="mt-8 max-w-2xl text-sm leading-6 text-[#9a98a8]">
        Same shopper key on every note. Website, Freshchat, Interakt, or their
        own bot can post door one. WhatsApp does not run our code. Their server
        posts the same fields. This is not a Shopify app and not a live
        WhatsApp install. Live cover signs the log. This one stores the notes
        and the hash.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/connect" className="pill pill-light">
          See the notes arrive
        </Link>
        <Link href="/shop" className="pill pill-ghost">
          Make them arrive
        </Link>
      </div>
    </Shell>
  );
}
