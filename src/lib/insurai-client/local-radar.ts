import type { Channel, Decision, DeliveryStatus, Origin, Source } from "../../contracts/interaction";

/** Restricted local demo read model; never includes unvalidated candidate text. */
export type LocalIncident = {
  id: string; traceId: string; createdAt: string; channel: Channel; origin: Origin;
  decision: Decision; deliveryStatus: DeliveryStatus; orderId: string | null;
  potentialExposurePaise: number | null; actualLossPaise: number | null;
};
export type LocalRadar = {
  origin: Origin; totalInteractions: number; totalIncidents: number;
  byChannel: Record<Channel, number>; byDecision: Record<Decision, number>; byDeliveryStatus: Record<DeliveryStatus, number>;
  potentialExposurePaise: number; unknownExposureCount: number; actualLossPaise: number; unknownLossCount: number;
  incidents: LocalIncident[]; nextCursor: string | null;
};
export type LocalHistoricalIncident = {
  incident: LocalIncident;
  policy: { id: string; effectiveFrom: string; effectiveTo: string; covered: boolean | null; excluded: boolean | null; deductiblePaise: number; remainingLimitPaise: number };
  reliance: { id: string; recordedAt: string };
  compensation: { id: string; recordedAt: string; amountPaise: number };
  eventAt: string; eligibleEvent: boolean | null;
};

/** Pinned detection only; no raw candidate, generic evidence JSON or customer delivery claim. */
export type LocalDetectedIncident = {
  incident: LocalIncident;
  model: string; configVersion: string; latencyMs: number; approvedResponse: string;
  order: { reference: "NC-1001"; product: "Final-sale headphones"; amountPaise: number; finalSale: true; defectWarrantyReview: true };
  source: Source; retrievedAt: string;
};
