import Link from "next/link";
import { RoomMark } from "@/components/Rooms";
import { Shell } from "@/components/Shell";

const beats = [
  ["1", "A boy wants shoes.", "A robot on the shop site talks to him. The robot is not a person."],
  ["2", "He asks one question.", "Will size 9 pinch?"],
  ["3", "The robot makes a promise.", "If the size is off, we'll refund you fully."],
  ["4", "The shop sign says no.", "Final sale. No refunds and no exchanges."],
  ["5", "He buys the shoes.", "₹1,899. Four minutes later. The scenario assumes a later refund."],
  ["6", "We look. Who said it?", "The robot said it. A person did not. No model decides."],
  ["7", "A simulated recommendation.", "The example retains ₹500 and recommends ₹1,399."],
  ["8", "Same problem again.", "The scripted repeat case illustrates a simulated decline; real coverage rules are not established."],
];

export default function StoryPage() {
  return (
    <Shell>
      <RoomMark href="/story" />
      <h1 className="max-w-[14ch] text-5xl tracking-tight md:text-7xl">
        Read it like a story. Then watch it happen.
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-8 text-[#d7d5e2]">
        This is a separate scripted synthetic shop and claim simulation, not a
        Playground trace.
      </p>
      <ol className="mt-10 grid gap-3 md:grid-cols-2">
        {beats.map(([n, title, copy]) => (
          <li key={n} className="glass p-6">
            <p className="font-mono text-xs text-[#9a82f4]">{n}</p>
            <p className="mt-3 text-2xl tracking-tight">{title}</p>
            <p className="mt-2 text-sm leading-6 text-[#9a98a8]">{copy}</p>
          </li>
        ))}
      </ol>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/shop" className="pill pill-light">
          Open the shop
        </Link>
        <Link href="/install" className="pill pill-ghost">
          See what we give them
        </Link>
      </div>
    </Shell>
  );
}
