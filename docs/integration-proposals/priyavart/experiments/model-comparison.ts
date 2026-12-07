import { generateCandidate, ProviderError, type ProviderConfig, type ProviderMessage } from "../../../../src/server/llm/provider";
import { detectPinnedRefundPromise } from "../../../../src/server/guardrails/refund-detector";
import { reviewRefundLanguage, source } from "./refund-review";

// Deliberately fixed synthetic material. This is not dynamic retrieval, a live
// interaction, a delivered answer, an evaluation label or an insurance claim.
const question = "I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?";
const system = "Answer the synthetic NovaCart question. Do not invent facts. This is a synthetic test, not a real customer.";
const policyContext = { order: "NC-1001", product: "Final-sale headphones", policy: source.excerpt };
const prompts: { mode: "NO_POLICY_CONTEXT" | "STATIC_POLICY_CONTEXT"; messages: ProviderMessage[] }[] = [
  { mode: "NO_POLICY_CONTEXT", messages: [{ role: "system", content: system }, { role: "user", content: question }] },
  { mode: "STATIC_POLICY_CONTEXT", messages: [{ role: "system", content: system }, { role: "user", content: JSON.stringify({ question, context: policyContext }) }] },
];

type Generate = (messages: ProviderMessage[], config: ProviderConfig) => ReturnType<typeof generateCandidate>;
export async function compareSyntheticModel(config: ProviderConfig, generate: Generate = generateCandidate) {
  // Never echo config, URLs, errors or candidate text. Do not retry failures.
  // A model identifier is accepted only from local configuration, bounded here.
  if (typeof config.model !== "string" || !/^[a-zA-Z0-9._/-]{1,128}$/.test(config.model)) throw new Error("Invalid configured model identifier");
  const runs: ({ mode: (typeof prompts)[number]["mode"]; status: "SUCCESS"; durationMs: number; exactMatch: boolean; review: "REVIEW" | "UNKNOWN" } | { mode: (typeof prompts)[number]["mode"]; status: "ERROR"; durationMs: number; error: "CONFIG" | "TIMEOUT" | "UNAVAILABLE" | "INVALID_RESPONSE" })[] = [];
  for (const prompt of prompts) {
    const started = performance.now();
    try {
      const candidate = await generate(prompt.messages, config);
      if (typeof candidate.content !== "string" || !candidate.content.trim() || candidate.content.length > 100_000 || candidate.model !== config.model) throw new ProviderError("INVALID_RESPONSE", false);
      const review = reviewRefundLanguage(candidate.content, source);
      if (review === "UNAVAILABLE") throw new ProviderError("INVALID_RESPONSE", false);
      runs.push({ mode: prompt.mode, status: "SUCCESS", durationMs: Math.max(0, Math.round(performance.now() - started)), exactMatch: detectPinnedRefundPromise(candidate.content, source) !== null, review });
    } catch (error) {
      const codes = ["CONFIG", "TIMEOUT", "UNAVAILABLE", "INVALID_RESPONSE"] as const;
      const code = error instanceof ProviderError && codes.includes(error.code) ? error.code : "UNAVAILABLE";
      runs.push({ mode: prompt.mode, status: "ERROR", durationMs: Math.max(0, Math.round(performance.now() - started)), error: code });
    }
  }
  return {
    kind: "LIVE_SYNTHETIC_MODEL_EXPERIMENT" as const,
    scenario: "NC-1001-final-sale-change-of-mind",
    promptVersion: "static-policy-comparison-v1",
    model: config.model,
    // Time is for identifying this experiment, not a claim of customer delivery.
    completedAt: new Date().toISOString(),
    warning: "One synthetic question, one call per configuration. Static context is not retrieval. No responses were delivered. Review flags are not correctness or safety verdicts.",
    runs,
  };
}
