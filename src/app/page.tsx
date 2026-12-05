import Link from "next/link";
import { rooms } from "@/components/Rooms";
import { Shell } from "@/components/Shell";

export default function Home() {
  return (
    <Shell>
      <p className="eyebrow">Four rooms. One walk.</p>
      <h1 className="mt-4 max-w-[13ch] text-5xl tracking-tight md:text-7xl">
        The robot said yes. The shop said no.
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-8 text-[#d7d5e2]">
        A brand is stuck with a bill its own robot created. We pay that bill
        once, name the exact fault, and do not pay it again until they fix the
        robot.
      </p>
      <Link href="/playground" className="pill pill-light mt-8">Launch InsurAI Lab →</Link>
      <ol className="mt-12 space-y-3">
        {rooms.map((room) => (
          <li key={room.href}>
            <Link href={room.href} className="room-door">
              <span className="room-index">{room.n}</span>
              <span>
                <span className="block text-3xl tracking-tight md:text-4xl">{room.title}</span>
                <span className="mt-2 block text-lg leading-7 text-[#d7d5e2]">{room.child}</span>
                <span className="mt-1 block text-sm leading-6 text-[#9a98a8]">{room.room}</span>
              </span>
              <span className="hidden text-2xl text-[#9a82f4] sm:block" aria-hidden>
                →
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Shell>
  );
}
