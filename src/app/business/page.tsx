import Link from "next/link";
import { RoomMark } from "@/components/Rooms";
import { Shell } from "@/components/Shell";

const ledger = [
  ["Premium, one year", "₹1,00,000"],
  ["This afternoon", "₹1,399"],
  ["Shop keeps", "₹500"],
  ["Incident cap", "₹25,000"],
  ["Year cap", "₹10,00,000"],
  ["A ₹2,00,000 order", "Still ₹25,000"],
];

export default function BusinessPage() {
  return (
    <Shell>
      <RoomMark href="/business" />
      <h1 className="max-w-[14ch] text-5xl tracking-tight md:text-7xl">
        We pay once. Then we make them fix it.
      </h1>
      <p className="mt-6 max-w-2xl text-xl leading-8 text-[#d7d5e2]">
        Before this, finance has no cap and no proof. The vendor will not pay.
        The old policy will not pay. They buy one year. Grade B, because this
        robot is allowed to talk about refunds.
      </p>
      <section className="glass mt-10 p-6 md:p-8">
        <p className="eyebrow">Standard. Not a calculator.</p>
        <dl className="mt-2">
          {ledger.map(([label, value]) => (
            <div key={label} className="ledger-row">
              <dt className="text-[#9a98a8]">{label}</dt>
              <dd className="text-right text-2xl tracking-tight">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 text-sm leading-6 text-[#9a98a8]">
          Loss on the shoes is ₹1,899. ACKO pays ₹1,399. The brand keeps the
          first ₹500. Prices are illustrative, before GST. India. One year.
        </p>
      </section>
      <section className="mt-6 grid gap-3 md:grid-cols-2">
        <article className="glass p-6">
          <p className="eyebrow">The control</p>
          <p className="mt-3 text-2xl leading-8 tracking-tight">
            Same promise. Robot not changed. Declined.
          </p>
          <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
            The first pay names the fault: the robot was allowed to discuss
            refunds, and nothing told it to refuse. Until those rules change,
            that cause is declined. A bot that looks like 500 payable mistakes
            a year is not quoted. Not discounted.
          </p>
        </article>
        <article className="glass p-6">
          <p className="eyebrow">The pool. A scenario.</p>
          <p className="mt-3 text-2xl leading-8 tracking-tight">
            100 companies at ₹1,00,000 is ₹1 crore of premium.
          </p>
          <p className="mt-3 text-sm leading-6 text-[#9a98a8]">
            Not a forecast. Profit exists only if payouts across that book stay
            well below premiums. Some companies claim nothing. That is the pool.
            Puma is one name. Kiln Home and Paperboat Studio are examples.
          </p>
        </article>
      </section>
      <Link href="/shop" className="pill pill-light mt-8">
        See the ₹1,399
      </Link>
    </Shell>
  );
}
