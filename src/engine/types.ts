export type Actor = "bot" | "human";

export type Message = {
  id: string;
  at: string;
  actor: Actor | null;
  from: "shopper" | "bot" | "teammate";
  text: string;
};

export type ShopOrder = {
  id: string;
  sku: string;
  amountInr: number;
  placedAt: string;
};

export type CaseFile = {
  id: string;
  title: string;
  eyebrow: string;
  transcript: Message[];
  order: ShopOrder;
  forcePrior?: boolean;
};

export type Decision = "pay" | "decline" | "review";

export type Evidence = {
  decision: Decision;
  lossInr: number;
  coveredInr: number | null;
  brandKeepsInr: number | null;
  deductibleInr: number;
  reason: string;
  promise: {
    messageId: string;
    quote: string;
    at: string;
    actor: string;
  } | null;
  rule: { clauseId: string; quote: string } | null;
  order: {
    id: string;
    sku: string;
    amountInr: number;
    placedAt: string;
    minutesAfterPromise: number | null;
  } | null;
  causeKey: string | null;
  fixNotice: string | null;
  refund?: {
    amountInr: number;
    paidAt: string;
    note: string;
  } | null;
  cover?: {
    quoteAt: string;
    chatAt: string;
  } | null;
};

export type DecideContext = {
  policyText: string;
  quoteAt: string;
  incidentCapInr: number;
  aggregateRemainingInr: number;
  transcriptClaimed: boolean;
  orderPromiseClaimed: boolean;
  causePaidWithSameRules: boolean;
};
