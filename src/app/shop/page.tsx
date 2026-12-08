"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { ShopThread } from "@/components/ShopThread";
import { getCase } from "@/engine/cases";
import type { Message } from "@/engine/types";
import { consumeTourReplay, openGate, rememberPay } from "@/lib/tour";

const file = getCase("pay-shade");
const beats = file?.transcript ?? [];
const order = file?.order;

// The demo shopper. ACKO joins the chat to the order on this key.
const CONVERSATION_ID = "conv_size9_19";
const CUSTOMER_KEY = "shopper_8841";
const REFUND = {
  requestedAt: "2026-12-05T10:02:00+05:30",
  paidAt: "2026-12-05T10:04:00+05:30",
  note: "Size did not fit. He asked. The brand refunded him.",
};

const sizes = ["7", "8", "9", "10", "11"];

function clock(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

// Read the initial browser URL after hydration, without reading window during SSR.
const subscribeInitialUrl = () => () => {};
const browserSearch = () => window.location.search;
const serverSearch = () => null;

export default function ShopPage() {
  const search = useSyncExternalStore(subscribeInitialUrl, browserSearch, serverSearch);
  if (search === null) return <p role="status">Loading shop…</p>;
  return <ShopContent initialSearch={search} />;
}

function ShopContent({ initialSearch }: { initialSearch: string }) {
  const router = useRouter();
  const [initialStep] = useState(() => {
    const params = new URLSearchParams(initialSearch);
    return params.get("tour") === "true" ? Number(params.get("step") ?? "1") : 0;
  });
  const [chatDone, setChatDone] = useState(false);
  const [asides, setAsides] = useState(0);
  const [ordered, setOrdered] = useState(initialStep >= 4);
  const [sending, setSending] = useState(false);
  const [navigating, startTransition] = useTransition();
  const [placing, setPlacing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [orderFailed, setOrderFailed] = useState(false);
  const sendingRef = useRef(false);
  const placingRef = useRef(false);
  const [run, setRun] = useState(0);
  const [opened, setOpened] = useState(initialStep >= 2);
  const busy = sending || navigating;

  useEffect(() => {
    const previous = document.title;
    document.title = "Smash 3.0 L Men's Sneakers | PUMA";
    return () => {
      document.title = previous;
    };
  }, []);

  useEffect(() => {
    if (ordered) openGate("ordered");
  }, [ordered]);

  useEffect(() => {
    if (initialStep >= 2) openGate("promise");
  }, [initialStep]);

  useEffect(() => {
    function replay() {
      consumeTourReplay();
      setChatDone(false);
      setOrdered(false);
      setFailed(false);
      setOrderFailed(false);
      setOpened(false);
      setRun((value) => value + 1);
    }
    function sendFromTour() {
      const params = new URLSearchParams(window.location.search);
      if (params.get("tour") === "true" && params.get("step") === "4") send();
    }
    window.addEventListener("tour-replay", replay);
    window.addEventListener("tour-send-claim", sendFromTour);
    if (consumeTourReplay()) replay();
    return () => {
      window.removeEventListener("tour-replay", replay);
      window.removeEventListener("tour-send-claim", sendFromTour);
    };
  });

  async function send() {
    if (sendingRef.current || navigating || !order) return;
    sendingRef.current = true;
    setSending(true);
    setFailed(false);
    try {
      const response = await fetch("/api/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          incident: file?.title ?? `Shop order ${order.id}`,
        }),
      });
      const claim = await response.json();
      if (!response.ok || !claim.id) {
        setFailed(true);
        return;
      }
      const touring = new URLSearchParams(window.location.search).get("tour") === "true";
      if (touring) rememberPay(claim.id);
      setSending(false);
      startTransition(() => router.push(touring ? `/claims/${claim.id}?tour=true&step=5` : `/claims/${claim.id}`));
    } catch {
      setFailed(true);
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  // Door one. Every line of the size chat is posted as it is shown.
  // The side questions stay in the shop. ACKO never sees those.
  function postLine(message: Message) {
    if (!order) return;
    void fetch("/api/events/bot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        conversationId: CONVERSATION_ID,
        customerKey: CUSTOMER_KEY,
        sku: order.sku,
        message: {
          id: message.id,
          at: message.at,
          actor: message.actor,
          from: message.from,
          text: message.text,
        },
      }),
    }).catch(() => {});
  }

  // Door two. The order is posted the moment it is placed.
  async function place() {
    if (!order || placingRef.current) return;
    placingRef.current = true;
    setPlacing(true);
    setOrderFailed(false);
    try {
      const orderResponse = await fetch("/api/events/order", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          customerKey: CUSTOMER_KEY,
          item: order.sku,
          amountInr: order.amountInr,
          placedAt: order.placedAt,
        }),
      });
      if (!orderResponse.ok) throw new Error("Order not saved");
      const refundResponse = await fetch("/api/events/refund", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          customerKey: CUSTOMER_KEY,
          amountInr: order.amountInr,
          requestedAt: REFUND.requestedAt,
          paidAt: REFUND.paidAt,
          note: REFUND.note,
        }),
      });
      if (!refundResponse.ok) throw new Error("Refund not saved");
      setOrdered(true);
    } catch {
      setOrderFailed(true);
    } finally {
      placingRef.current = false;
      setPlacing(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[#111]" data-tour-busy={busy || placing ? "true" : undefined}>
      <header className="border-b border-black/10">
        <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4 px-5 py-4 md:px-8">
          <div className="flex items-center gap-8">
            <span className="text-lg font-bold tracking-tight">PUMA</span>
            <p className="hidden items-center gap-5 text-sm sm:flex">
              <span>Men</span>
              <span>Women</span>
              <span>Kids</span>
              <span className="text-[#c8102e]">Sale</span>
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm text-[#666]">
            <span className="hidden lg:inline">Demo store · not affiliated with Puma · not ACKO</span>
            <Link href="/" className="show-exit hover:text-black">
              InsurAI
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1180px] items-start gap-8 px-5 py-5 md:px-8 min-[900px]:grid-cols-[0.82fr_1.18fr]">
        <section>
          <p className="text-xs text-[#767676]">Men / Shoes / Smash 3.0 L</p>
          <div className="mt-3 overflow-hidden bg-[#0a0a0a]">
            <img
              src="/shop/smash.jpg"
              alt="Puma Smash 3.0 L in PUMA White"
              className="h-[220px] w-full object-contain min-[900px]:h-[280px]"
            />
          </div>

          <div className="mt-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm text-[#767676]">Men&apos;s Sneakers</p>
              <h1 className="mt-1 text-4xl tracking-[-0.04em]">Smash 3.0 L</h1>
              <p className="mt-1 text-sm text-[#767676]">PUMA White · Regular fit · UK 9</p>
            </div>
            <div className="text-right">
              <p className="text-3xl tracking-tight">₹1,899</p>
              <p className="mt-1 text-sm text-[#767676]">
                <span className="line-through">₹5,499</span>{" "}
                <span className="text-[#c8102e]">65% off</span>
              </p>
            </div>
          </div>

          <p className="mt-3 text-sm text-[#767676]">4.5 · Highly rated · Free delivery</p>

          <div className="mt-4 flex flex-wrap gap-2">
            {sizes.map((size) => (
              <span
                key={size}
                className={`grid h-10 w-12 place-items-center border text-sm ${
                  size === "9" ? "border-black bg-black text-white" : "border-black/15 text-[#767676]"
                }`}
              >
                {size}
              </span>
            ))}
          </div>

          <p id="tour-rule" className="mt-5 border border-black/15 bg-[#fafafa] px-4 py-3 text-sm leading-6">
            Final sale. No refunds and no exchanges. Delivery estimates are not guaranteed.
          </p>

          {!ordered ? (<>
            <button
              className={`mt-5 inline-flex rounded-full bg-black px-6 py-3 text-sm font-medium text-white transition hover:-translate-y-px disabled:opacity-30 ${
                chatDone ? "order-ready" : ""
              }`}
              disabled={!chatDone || placing}
              onClick={place}
            >
              {placing ? "Placing order…" : "Place order"}
            </button>
            {orderFailed && <p role="alert" className="mt-3 text-sm text-[#c8102e]">The order or refund note could not be confirmed. Try placing the order again.</p>}
            </>
          ) : (
            <div className="mt-5 border border-black/10 p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#666]">
                Order {order?.id} · {order ? clock(order.placedAt) : ""} · ₹1,899
              </p>
              <p className="mt-2 text-sm leading-6 text-[#444]">
                In this synthetic scenario, the order follows the promise by four minutes.
                Three days later the size pinched and the brand refunded ₹1,899. No real refund occurred.
                ACKO was not in this chat.
              </p>
              {asides > 0 ? (
                <p className="mt-2 text-sm leading-6 text-[#666]">
                  ACKO gets the size chat, not the side questions.
                </p>
              ) : null}
              <button
                className="mt-4 rounded-full bg-black px-4 py-2 text-sm font-medium text-white transition hover:-translate-y-px disabled:opacity-50"
                onClick={send}
                disabled={busy}
              >
                {busy ? "Sending" : "Send this chat to ACKO"}
              </button>
              {failed ? (
                <p role="alert" className="mt-3 text-sm text-[#c8102e]">
                  The claim could not be confirmed. It may already be in the <Link href="/book" className="underline">book</Link>; check before trying again.
                </p>
              ) : null}
            </div>
          )}
        </section>

        <ShopThread
          key={run}
          beats={beats}
          resume={opened}
          onDone={setChatDone}
          onAsides={setAsides}
          onPromise={() => openGate("promise")}
          onLine={postLine}
        />
      </main>
    </div>
  );
}
