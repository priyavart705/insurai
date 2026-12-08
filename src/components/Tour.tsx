"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  TOUR,
  declineClaimId,
  hasGate,
  payClaimId,
  readTourStep,
  rememberDecline,
  requestTourReplay,
  resetGates,
  subscribeGates,
} from "@/lib/tour";

const SPOT: Record<number, string> = {
  2: "tour-promise",
  3: "tour-rule",
  6: "tour-fix",
  8: "policy",
};

export function Tour() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const on = params.get("tour") === "true";
  const step = readTourStep(params.get("step"));
  const beat = TOUR[step - 1];
  const [tick, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const held = useRef(false);
  const filing = useRef(false);
  const ready = !beat.wait || hasGate(beat.wait);

  useEffect(() => {
    const stop = subscribeGates(() => setTick((value) => value + 1));
    return () => {
      stop();
    };
  }, []);

  useEffect(() => {
    if (on) document.documentElement.dataset.tour = "on";
    else delete document.documentElement.dataset.tour;
  }, [on]);

  useEffect(() => {
    if (!on || pathname !== "/") return;
    resetGates();
    requestTourReplay();
    router.replace("/shop?tour=true");
  }, [on, pathname, router]);

  const atShopStart = useRef(false);
  useEffect(() => {
    const start = on && pathname === "/shop" && !params.get("step");
    if (start && !atShopStart.current) resetGates();
    atShopStart.current = start;
  }, [on, pathname, params]);

  useEffect(() => {
    if (!on || held.current) return;
    if (step === 1 && hasGate("promise") && pathname === "/shop") {
      router.replace("/shop?tour=true&step=2");
    }
    if (step === 3 && hasGate("ordered") && pathname === "/shop") {
      router.replace("/shop?tour=true&step=4");
    }
  }, [on, step, tick, pathname, router]);

  useEffect(() => {
    if (!on || !ready) return;
    const id = SPOT[step];
    const node = id ? document.getElementById(id) : null;
    node?.classList.add("tour-spot");
    node?.scrollIntoView({
      behavior: "smooth",
      block: id === "policy" ? "start" : "center",
    });
    return () => node?.classList.remove("tour-spot");
  }, [on, ready, step, tick]);

  useEffect(() => {
    if (!on || !ready) return;
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || target?.isContentEditable || target?.closest("input, textarea, select, button, [role='button']")) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        forward();
      }
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        back();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!on || pathname === "/") return null;

  function skip() {
    if (filing.current || document.querySelector('[data-tour-busy="true"]')) return;
    router.replace(pathname);
  }

  function replay() {
    if (filing.current || document.querySelector('[data-tour-busy="true"]')) return;
    held.current = false;
    setFailed(false);
    resetGates();
    requestTourReplay();
    router.push("/shop?tour=true");
  }

  function back() {
    if (filing.current || document.querySelector('[data-tour-busy="true"]')) return;
    held.current = true;
    if (step <= 1) {
      router.push("/bring?step=2");
      return;
    }
    const previous = step - 1;
    if (previous <= 4) {
      router.push(`/shop?tour=true&step=${previous}`);
      return;
    }
    if (previous === 5 || previous === 6) {
      const id = payClaimId();
      router.push(id ? `/claims/${id}?tour=true&step=${previous}` : "/shop?tour=true&step=4");
      return;
    }
    if (previous === 7) {
      const id = declineClaimId();
      router.push(id ? `/claims/${id}?tour=true&step=7` : "/cover?tour=true&step=8");
      return;
    }
    if (previous === 8) {
      router.push("/cover?tour=true&step=8");
      return;
    }
    router.push("/book?tour=true&step=9");
  }

  async function forward() {
    if (!ready || step >= TOUR.length || filing.current || document.querySelector('[data-tour-busy="true"]')) return;
    held.current = false;
    setFailed(false);
    filing.current = true;
    try {
    if (step === 4) {
      window.dispatchEvent(new Event("tour-send-claim"));
      return;
    }
    if (step === 6) {
      try {
        const response = await fetch("/api/claims", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ caseId: "decline-repeat", reuse: true }),
        });
        const claim = await response.json();
        if (!response.ok || !claim.id) {
          setFailed(true);
          return;
        }
        rememberDecline(claim.id);
        router.push(`/claims/${claim.id}?tour=true&step=7`);
      } catch {
        setFailed(true);
      }
      return;
    }
    const next = step + 1;
    if (next <= 4) {
      router.push(`/shop?tour=true&step=${next}`);
      return;
    }
    if (next === 5 || next === 6) {
      const id = payClaimId();
      if (id) router.push(`/claims/${id}?tour=true&step=${next}`);
      return;
    }
    if (next === 8) {
      router.push("/cover?tour=true&step=8");
      return;
    }
    if (next === 9) {
      router.push("/book?tour=true&step=9");
      return;
    }
    router.push("/connect?tour=true&step=10");
    } finally {
      filing.current = false;
    }
  }

  const place =
    pathname === "/shop"
      ? "fixed top-36 left-6 z-40 w-[min(100%-2.5rem,320px)]"
      : "fixed bottom-5 left-5 z-40 w-[min(100%-2.5rem,340px)]";

  if (!ready) {
    return (
      <button
        className={`fixed z-40 font-mono text-[10px] uppercase tracking-[0.18em] text-[#9a98a8] ${
          pathname === "/shop" ? "top-36 left-6" : "bottom-5 left-5"
        }`}
        onClick={skip}
      >
        Skip
      </button>
    );
  }

  return (
    <aside
      key={step}
      className={`sheet-in rounded-3xl border border-white/15 bg-[#030306]/94 p-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.35)] ${place}`}
    >
      <Link
        href="/shop?tour=true"
        onClick={(event) => {
          event.preventDefault();
          replay();
        }}
        className="absolute top-3 right-4 font-mono text-xs text-white/40 hover:text-white"
        aria-label="Replay the tour"
      >
        ?
      </Link>
      <p className="pr-6 text-lg leading-snug tracking-tight">{beat.card}</p>
      {failed ? (
        <p className="mt-2 text-sm text-[#ffb45e]">
          The claim could not be confirmed. Check the book before trying again.
        </p>
      ) : null}
      <div className="mt-4 flex items-center gap-2">
        <button className="rounded-full px-3 py-2 text-sm text-white/70 hover:text-white" onClick={back}>
          Back
        </button>
        <button className="rounded-full px-3 py-2 text-sm text-white/70 hover:text-white" onClick={skip}>
          Skip
        </button>
        {step < TOUR.length ? (
          <button className="pill pill-light ml-auto px-4 py-2 text-sm" onClick={forward}>
            Next
          </button>
        ) : null}
      </div>
    </aside>
  );
}
