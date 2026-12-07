export type TourGate = "promise" | "ordered" | "paid" | "declined";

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
    card: "Simulated recommendation: ₹1,399, with ₹500 retained by the brand. No payment is made.",
    wait: "paid",
  },
  { step: 6, card: "The bot must stop offering refunds.", wait: "paid" },
  { step: 7, card: "Scripted repeat case: simulated decline.", wait: "declined" },
  {
    step: 8,
    card: "Illustrative quote: ₹1,00,000 a year. No policy is issued.",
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
