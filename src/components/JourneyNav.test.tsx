import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JourneyNav, JourneyNext } from "./JourneyNav";
import ClaimJourneyPage from "../app/journey/claim/page";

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
