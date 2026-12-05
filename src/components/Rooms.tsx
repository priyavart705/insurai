import Link from "next/link";

export const rooms = [
  {
    n: "01",
    href: "/why",
    title: "Pain",
    child: "The shop has to pay a promise it did not make.",
    room: "Cyber will not pay this. The vendor will not pay this.",
  },
  {
    n: "02",
    href: "/story",
    title: "Product",
    child: "The robot said it. We pay ₹1,399. Once.",
    room: "Loss ₹1,899. The shop keeps ₹500. Then the same problem stops.",
  },
  {
    n: "03",
    href: "/install",
    title: "Install",
    child: "Two notes from the tools they already use.",
    room: "Not an SDK. The bot posts the chat. The shop posts the order.",
  },
  {
    n: "04",
    href: "/business",
    title: "Business",
    child: "₹1,00,000 a year. One bad afternoon is capped.",
    room: "The repeat decline is how the pool stays solvent.",
  },
];

export function RoomMark({ href }: { href: string }) {
  const index = rooms.findIndex((room) => room.href === href);
  const room = rooms[index];
  const next = rooms[index + 1];
  if (!room) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
      <p className="eyebrow">
        {room.n} {room.title}
      </p>
      {next ? (
        <Link href={next.href} className="text-sm text-[#9a98a8] hover:text-white">
          Next · {next.title}
        </Link>
      ) : (
        <Link href="/" className="text-sm text-[#9a98a8] hover:text-white">
          Back to the walk
        </Link>
      )}
    </div>
  );
}
