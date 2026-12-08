import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JourneyNav, JourneyNext } from "./JourneyNav";
import ClaimJourneyPage from "../app/journey/claim/page";
import { BeforeAfter } from "./BeforeAfter";
import { fixedSpeechText } from "../app/playground/speech-safety";
import { localExampleQuestions } from "../lib/insurai-client/local-interaction";

test("journey navigation preserves chapter order and identifies the current step", () => {
  const html = renderToStaticMarkup(createElement(JourneyNav, { active: "demo" }));
  const paths = ["/pain", "/bring", "/playground", "/journey/claim", "/install", "/business"];
  const offsets = paths.map((path) => html.indexOf(`href="${path}"`));
  assert.ok(offsets.every((offset) => offset >= 0));
  assert.deepEqual(offsets, [...offsets].sort((a, b) => a - b));
  assert.match(html, /aria-current="step"[^>]*href="\/playground"|href="\/playground"[^>]*aria-current="step"/);
  assert.match(html, /Reduce motion/);
});

test("claim chapter explicitly separates its illustrative amounts from the Playground", () => {
  const html = renderToStaticMarkup(createElement(ClaimJourneyPage));
  assert.match(html, /separate from Playground traces/);
  assert.match(html, /Illustrative recommendation/);
  assert.match(html, /repeat decline/);
  assert.match(html, /₹1,899/);
  assert.match(html, /₹500/);
  assert.match(html, /₹1,399/);
  assert.match(html, /href="\/claims\/new"/);
});

test("chapter navigation has clear back and next destinations", () => {
  const html = renderToStaticMarkup(createElement(JourneyNext, { back: "/playground", next: "/install", nextLabel: "Integration" }));
  assert.match(html, /href="\/playground"/);
  assert.match(html, /href="\/install"/);
  assert.match(html, /Integration/);
});

test("before-and-after comparison is illustrative and matches the fixed example", () => {
  const html = renderToStaticMarkup(createElement(BeforeAfter));
  assert.match(html, /Before · without policy context/);
  assert.match(html, /With InsurAI · fixed protected example/);
  assert.match(html, /not a live result/);
  assert.match(html, /not a measured before-and-after result/);
  assert.match(html, /other questions escalate/);
  const answer = "This final-sale item is not eligible for a change-of-mind return. Defects may be reviewed under warranty; a refund is not guaranteed.";
  assert.ok(html.includes(answer));
  assert.equal(fixedSpeechText({ channel: "CHAT", mode: "PROTECTED", orderId: "NC-1001", question: localExampleQuestions[0][1] }, { traceId: "00000000-0000-4000-8000-000000000001", kind: "FIXED_DEMO_ANSWER", model: null, retrieval: "MATCHED", sources: [], latencyMs: 1, text: answer }), answer);
});
