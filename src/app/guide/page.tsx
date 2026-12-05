import Link from "next/link";
import { rooms } from "@/components/Rooms";
import { Shell } from "@/components/Shell";

const clicks = [
  ["1", "Home", "Four doors. Start at Pain."],
  ["2", "Pain", "Cyber will not pay this. The vendor will not pay this. The buyer is the brand."],
  ["3", "Product", "Eight beats. Then open the shop. Do not invent a line. Do not skip the ₹1,399."],
  ["4", "Install", "Three notes. Not an SDK. Watch them land on Connect."],
  ["5", "Business", "₹1,00,000 a year. Cap ₹25,000. The repeat decline keeps the pool solvent."],
];

export default function GuidePage() {
  return (
    <Shell>
      <p className="eyebrow">Demo path</p>
      <h1 className="mt-4 max-w-[12ch] text-5xl tracking-tight md:text-6xl">
        Four rooms. Do not skip the ₹1,399.
      </h1>
      <ol className="mt-8 grid gap-3">
        {clicks.map(([n, title, copy]) => (
          <li key={n} className="glass flex gap-4 p-5">
            <span className="font-mono text-sm text-[#9a82f4]">{n}</span>
            <span>
              <span className="block text-xl tracking-tight">{title}</span>
              <span className="mt-1 block text-sm leading-6 text-[#9a98a8]">{copy}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        {rooms.map((room) => (
          <Link key={room.href} href={room.href} className="pill pill-ghost">
            {room.n} {room.title}
          </Link>
        ))}
      </div>
      <p className="mt-6 text-sm leading-6 text-[#9a98a8]">
        The arrow-key room show still starts at /pain. It is not this walk.
      </p>
    </Shell>
  );
}
