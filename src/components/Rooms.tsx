import Link from "next/link";

export const rooms = [
  {
    n: "01",
    href: "/why",
    title: "Pain",
    child: "A bot promise can create a business risk.",
    room: "Existing insurance and vendor contracts depend on their terms.",
  },
  {
    n: "02",
    href: "/story",
    title: "Product",
    child: "Explore a separate ₹1,399 simulated recommendation.",
    room: "Illustrative loss ₹1,899, less ₹500 deductible.",
  },
  {
    n: "03",
    href: "/install",
    title: "Install",
    child: "An integration concept, not a working SDK.",
    room: "The separate scripted shop sends synthetic demo notes.",
  },
  {
    n: "04",
    href: "/business",
    title: "Business",
    child: "An illustrative business scenario, not a quote.",
    room: "Potential value requires underwriting and validation.",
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
