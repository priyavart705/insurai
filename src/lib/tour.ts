export type TourGate = "promise" | "ordered" | "reviewed" | "declined";

export type TourBeat = {
  step: number;
  card: string;
  wait: TourGate | null;
};

export const TOUR: TourBeat[] = [
  { step: 1, card: "He is about to leave.", wait: null },
  { step: 2, card: "That promise created the exposure.", wait: "promise" },
  { step: 3, card: "The page already said no.", wait: "promise" },
  { step: 4, card: "Simulated scenario: three days later, the brand refunds ₹1,899.", wait: "ordered" },
  {
    step: 5,
    card: "Review the simulated decision and its evidence. Previous claims can affect the result.",
    wait: "reviewed",
  },
  { step: 6, card: "Consider how the bot's refund promise could be corrected.", wait: "reviewed" },
  { step: 7, card: "Scripted repeat case: simulated decline.", wait: "declined" },
  {
    step: 8,
    card: "Illustrative quote: ₹1,00,000 a year.",
    wait: null,
  },
  { step: 9, card: "Illustrative. Not a claim rate.", wait: null },
  { step: 10, card: "Proposed. A filing plus a toggle.", wait: null },
];

export function readTourStep(raw: string | null) {
  const step = Number(raw ?? "1");
  if (!Number.isInteger(step) || step < 1) return 1;
  return Math.min(step, TOUR.length);
}

const gates = new Set<TourGate>();
const listeners = new Set<() => void>();
const replayKey = "insurai-tour-replay-pending";
let replayPending = false;

export function requestTourReplay() {
  replayPending = true;
  try { sessionStorage.setItem(replayKey, "1"); } catch { /* The active shop can still receive the event. */ }
  window.dispatchEvent(new Event("tour-replay"));
}

export function consumeTourReplay() {
  let pending = replayPending;
  replayPending = false;
  try {
    pending ||= sessionStorage.getItem(replayKey) === "1";
    sessionStorage.removeItem(replayKey);
  } catch { /* The in-memory flag covers client-side navigation. */ }
  return pending;
}

export function openGate(gate: TourGate) {
  gates.add(gate);
  listeners.forEach((listener) => listener());
}

export function hasGate(gate: TourGate) {
  return gates.has(gate);
}

export function resetGates() {
  gates.clear();
  listeners.forEach((listener) => listener());
}

export function subscribeGates(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function payClaimId() {
  return sessionStorage.getItem("insurai-tour-pay");
}

export function declineClaimId() {
  return sessionStorage.getItem("insurai-tour-decline");
}

export function rememberPay(id: string) {
  sessionStorage.setItem("insurai-tour-pay", id);
}

export function rememberDecline(id: string) {
  sessionStorage.setItem("insurai-tour-decline", id);
}
