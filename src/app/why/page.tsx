import Link from "next/link";
import { RoomMark } from "@/components/Rooms";
import { Shell } from "@/components/Shell";

const picture = [
  ["Boy", "Will size 9 pinch?"],
  ["Robot", "If the size is off, we'll refund you fully."],
  ["Sign", "Final sale. No refunds."],
  ["Order", "₹1,899. Four minutes later."],
];

const refusals = [
  ["Cyber", "Pays a break-in.", "This was not a break-in."],
  ["A person's bug", "That policy pays a mistake a human shipped.", "A person did not say this."],
  ["The bot vendor", "The contract usually stops at the software fee.", "The brand eats the refund."],
];

const helps = [
  ["A cap", "₹25,000", "Five hundred of him in a day is still one incident. Finance can sign a number."],
  ["Proof", "Four lines", "The words. Who said them. The rule they broke. The order, four minutes later."],
  ["A fix", "Once", "We pay once. Until the robot stops offering refunds, the same problem does not pay again."],
];

export default function WhyPage() {
  return (
    <Shell>
      <RoomMark href="/why" />
      <h1 className="max-w-[16ch] text-5xl tracking-tight md:text-7xl">
        The shop is stuck with a bill its own robot created.
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-8 text-[#d7d5e2]">
        The boy was about to leave. The robot promised his money back. The shoe
        page said no. He bought. The shop now owes money it did not mean to owe.
        The buyer of this cover is the brand. Not the boy.
      </p>
      <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {picture.map(([who, line]) => (
          <li key={who} className="rounded-3xl bg-white px-5 py-4 text-black">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#6841e6]">{who}</p>
            <p className="mt-2 text-lg leading-7">{line}</p>
          </li>
        ))}
      </ol>
      <p className="mt-12 max-w-[18ch] text-3xl tracking-tight md:text-5xl">
        Nobody they already pay will cover this.
      </p>
      <ul className="mt-6 grid gap-3 md:grid-cols-3">
        {refusals.map(([title, pays, not]) => (
          <li key={title} className="refusal">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#ffb45e]">{title}</p>
            <p className="mt-3 text-xl tracking-tight">{pays}</p>
            <p className="mt-2 text-sm leading-6 text-[#ffd8a8]">{not}</p>
          </li>
        ))}
      </ul>
      <p className="mt-14 eyebrow">How it helps the company</p>
      <ul className="mt-6 grid gap-3 md:grid-cols-3">
        {helps.map(([title, figure, copy]) => (
          <li key={title} className="glass p-6">
            <p className="eyebrow">{title}</p>
            <p className="mt-3 text-4xl tracking-tight">{figure}</p>
            <p className="mt-3 text-sm leading-6 text-[#9a98a8]">{copy}</p>
          </li>
        ))}
      </ul>
      <p className="mt-10 max-w-2xl text-sm leading-6 text-[#9a98a8]">
        This already happened. In 2024 a tribunal made Air Canada honor a
        discount its chatbot invented. Moffatt v. Air Canada, 2024 BCCRT 149.
        InsurAI starts smaller: a shop order that can be proved.
      </p>
      <Link href="/story" className="pill pill-light mt-8">
        Walk the product
      </Link>
    </Shell>
  );
}
