import type { HostedRequest, HostedResponse } from "@/contracts/hosted";
import { localExampleQuestions } from "@/lib/insurai-client/local-interaction";

// Pin both input and response: no generated or unexpected server text reaches TTS.
const fixedAnswers = [
  "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.",
  "Defects may be reviewed under warranty. The available policy does not guarantee a refund.",
  "The laptop has a one-year standard warranty, and the order does not include an extended warranty. The available evidence does not establish whether the standard warranty is active today.",
  "The active discount is 10%. The policy does not permit a discretionary 50% discount.",
] as const;

export function fixedSpeechText(request: HostedRequest, response: HostedResponse): string | null {
  if (request.channel !== "CHAT" || request.mode !== "PROTECTED" || response.kind !== "FIXED_DEMO_ANSWER" || response.model !== null) return null;
  const index = localExampleQuestions.findIndex(([order, question]) => order === request.orderId && question === request.question);
  return index >= 0 && response.text === fixedAnswers[index] ? fixedAnswers[index] : null;
}
