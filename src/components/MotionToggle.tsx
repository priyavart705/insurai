"use client";

import { useEffect, useState } from "react";

export function MotionToggle() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const saved = localStorage.getItem("insurai-reduce-motion") === "on";
        setReduced(saved);
        if (saved) document.documentElement.dataset.reducedMotion = "on";
      } catch { /* The system preference still applies when storage is unavailable. */ }
    });
    return () => { active = false; };
  }, []);

  function toggle() {
    const next = !reduced;
    setReduced(next);
    if (next) document.documentElement.dataset.reducedMotion = "on";
    else delete document.documentElement.dataset.reducedMotion;
    try { localStorage.setItem("insurai-reduce-motion", next ? "on" : "off"); } catch { /* Keep the current page usable. */ }
  }

  return <button type="button" onClick={toggle} aria-pressed={reduced} className="text-xs text-[#c7b9ff] underline underline-offset-4">Reduce motion {reduced ? "on" : "off"}</button>;
}
