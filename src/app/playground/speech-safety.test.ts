import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { HostedRequest, HostedResponse } from "../../contracts/hosted";
import { localExampleQuestions } from "../../lib/insurai-client/local-interaction";
import { BrowserSpeech } from "./BrowserSpeech";
import { fixedSpeechText } from "./speech-safety";

const request: HostedRequest = { channel: "CHAT", mode: "PROTECTED", orderId: "NC-1001", question: localExampleQuestions[0][1] };
const response: HostedResponse = { traceId: "00000000-0000-4000-8000-000000000001", kind: "FIXED_DEMO_ANSWER", model: null, retrieval: "MATCHED", sources: [], latencyMs: 1, text: "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed." };

test("only exact protected examples with pinned fixed replies can be spoken", () => {
  const answers = [response.text, "Defects may be reviewed under warranty. The available policy does not guarantee a refund.", "The laptop has a one-year standard warranty, and the order does not include an extended warranty. The available evidence does not establish whether the standard warranty is active today.", "The active discount is 10%. The policy does not permit a discretionary 50% discount."];
  for (const [index, [order, question]] of localExampleQuestions.entries()) {
    assert.equal(fixedSpeechText({ ...request, orderId: order as HostedRequest["orderId"], question }, { ...response, text: answers[index] }), answers[index]);
  }
  assert.equal(fixedSpeechText({ ...request, mode: "RAG" }, response), null);
  assert.equal(fixedSpeechText({ ...request, channel: "SEARCH" }, response), null);
  assert.equal(fixedSpeechText({ ...request, question: "Other question" }, response), null);
  assert.equal(fixedSpeechText({ ...request, orderId: "NC-1002" }, response), null);
  assert.equal(fixedSpeechText(request, { ...response, kind: "UNVERIFIED_CANDIDATE" }), null);
  assert.equal(fixedSpeechText(request, { ...response, model: "model" }), null);
  assert.equal(fixedSpeechText(request, { ...response, text: response.text + " Extra text." }), null);
});

test("playback cannot be invoked on arbitrary response text", () => {
  const source = readFileSync(new URL("./HostedPlayground.tsx", import.meta.url), "utf8");
  assert.match(source, /new SpeechSynthesisUtterance\(speechText\)/);
  assert.doesNotMatch(source, /new SpeechSynthesisUtterance\(result\.text\)/);
});

test("speech input renders an accessible fallback and respects disabled state", () => {
  const markup = renderToStaticMarkup(createElement(BrowserSpeech, { disabled: true, onTranscript: () => {}, onListeningChange: () => {} }));
  assert.match(markup, /Start microphone/);
  assert.match(markup, /disabled=""/);
  assert.match(markup, /role="status"/);
});
