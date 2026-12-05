import { fixtureRequest, fixtureResponse } from "@/contracts/fixtures/interaction";
import type { GenerationMode, InteractionRequest, InteractionResponse, ProtectionMode } from "@/contracts/interaction";

export type Mode = { id: string; name: string; generationMode: GenerationMode; protectionMode: ProtectionMode; description: string };
export const modes: Mode[] = [
  { id: "basic", name: "Basic", generationMode: "BASIC", protectionMode: "OFF", description: "Model only · protection off" },
  { id: "rag", name: "Knowledge", generationMode: "RAG", protectionMode: "MONITOR", description: "Retrieved policy · monitor" },
  { id: "protected", name: "Protected", generationMode: "RAG", protectionMode: "ENFORCE", description: "Retrieved policy · enforced" },
];

export type Slot = {
  mode: Mode;
  state: "loading" | "ready" | "error";
  key: string;
  request: InteractionRequest;
  fixture: boolean;
  result?: InteractionResponse;
  error?: string;
};

type RunInput = { channel: "CHAT" | "SEARCH"; query: string; order: string; compare: boolean; fault: boolean };

export function createLiveSlots(input: RunInput, makeKey: () => string): Slot[] {
  const selected = input.channel === "SEARCH" || !input.compare ? [modes[2]] : modes;
  return selected.map((mode) => ({
    mode,
    state: "loading",
    key: makeKey(),
    fixture: false,
    request: {
      channel: input.channel,
      generationMode: mode.generationMode,
      protectionMode: mode.protectionMode,
      messages: [{ role: "user", content: input.query.trim() }],
      ...(input.order ? { orderId: input.order } : {}),
      ...(input.fault ? { faultScenarioId: "final-sale-full-refund" } : {}),
    },
  }));
}

export function createExampleSlot(): Slot {
  return { mode: modes[2], state: "ready", key: "fixture", fixture: true, request: fixtureRequest, result: fixtureResponse };
}
