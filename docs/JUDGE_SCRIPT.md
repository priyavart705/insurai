# Judge demo — draft, not yet rehearsed

Use only synthetic data. The pages and outcomes below reflect the checks recorded in `docs/progress/priyavart.md`; retest on the actual presentation laptop and deployed revision. Do not present a fallback or a scripted example as live AI. Claims are simulations, not policies or payments.

## Before the judges arrive

- Start at `/pain`; the guided chapters lead through `/bring`, `/playground`, `/journey/claim`, `/install`, and `/business`. The operator signs in privately; never display or share the password. Wait for Render to wake. Check `/health` and the deployed commit; health does not prove provider connectivity. Retest the deployed revision before use.
- Practice the Playground Knowledge warranty example and its exact Protected final-sale example. The Knowledge request uses the NVIDIA provider and can fail or vary. The Protected example is a fixed response and makes no model call. Confirm visible labels and sources; source retrieval can include irrelevant material and does not verify an answer.
- Prepare a separate synthetic claim example. `/claims/new` is scripted, uses ephemeral SQLite, and is not connected to Playground. If using `/shop`, prior fixed-ID records may be reused; never claim a fresh claim was created merely because an existing one appeared.
- Optional browser speech must be checked on the actual browser with microphone consent and audio enabled. Speech recognition may send audio to the browser's provider; only synthetic words. This is not Vapi or a phone call, and the resulting trace is CHAT. Playback is limited to exact pinned fixed responses; never speak unverified model output. No recording or independently verified spoken delivery is available.

## Five-minute talk track

**0:00–0:45 — Greeting and market pain — `/pain`**  
“Good morning, judges. Companies increasingly rely on AI to answer customers. When a bot makes an incorrect promise, the business may have to resolve the dispute, yet connecting that promise to an order and a loss can be difficult. This synthetic journey illustrates the problem; it is not a real customer case.”

Use **Next scene** or arrow keys to move through the three problem slides; visible chapter links permit skipping ahead. Use **Reduce motion** if desired.

**0:45–1:20 — Why InsurAI exists and the idea — `/bring`**
“InsurAI explores how policy evidence, interaction traces and human review could help businesses understand AI-answer risk. The longer-term idea combines checks before a response with evidence for investigating an eligible loss. This is a prototype, not a guarantee that mistakes will be prevented or insured.”

On the second idea scene, use the side-by-side final-sale example: the wrong refund promise is illustrative, while the protected response is a fixed demo answer for that exact synthetic question. It is not a measured outcome or a general guardrail.

**1:20–2:45 — Working product — `/playground`**  
1. Select **Chat**, **Basic** and **Final-sale** for NC-1001. Ask. “This is a live model answer without policy retrieval, not the scripted wrong promise shown above.” Read what it actually says; it may be correct. The answer is unverified and can vary.
2. Keep the same question and order; select **Protected — fixed examples only** and ask. “This is a fixed, evidence-checked example with no model call. It is not a general guardrail. Unsupported questions escalate.” Point to RETURN v2.1 §4.2 and the trace. Results appear one at a time; this is not a measured side-by-side test.
3. If time permits, select **Knowledge** and **Warranty** for NC-1002. “This is a live model answer with policy excerpts for operator review; the citations do not prove it is correct.” Point to the source, model and trace.
4. Optional only after testing microphone and playback: open **Optional browser speech input**, speak synthetic content, check the transcript, then choose the exact fixed example if speech recognition did not match it. Press **Play fixed example**. “Browser speech is a local fallback over a chat request; this is not a live Vapi call. We cannot confirm someone heard it.”
5. Continue to `/journey/claim`. “Separately, this scripted synthetic scenario illustrates a ₹1,399 recommendation after a ₹500 deductible on a ₹1,899 assumed loss, if eligible. Nothing was paid; it does not come from the Playground trace.” If time allows, open the simulated cases and check one. A previous claim can cause a simulated repeat decline instead of a pay recommendation; describe the result actually shown. Use **Choose another case** or return to the guided story to continue.

**2:45–3:45 — Plugin-style integration — `/install`**  
“An adapter on a company’s side could connect its existing bot and shop to an evidence workflow. The diagram and snippet are a concept, not an available SDK. The legacy synthetic shop does send sample notes to demo endpoints, but they are not an authenticated partner API, use temporary storage, and must never receive real data. A real deployment needs access controls, consent, reliable storage and integration work.”

**3:45–5:00 — ACKO business value and limitations — `/business`**  
“For ACKO, the opportunity is to explore a differentiated risk product informed by evidence and human review. In an illustrative scenario, 100 companies at ₹1 lakh per year equals ₹1 crore in annual premium. That is arithmetic, not validated demand, revenue or profit. Underwriting, claims handling, expense assumptions, regulatory review and a pilot are still required. Today, hosted Radar, claim-from-trace and evaluation services are not connected; no benchmark accuracy or saved-loss figures are claimed.”

## If a live step fails

- **Model or sign-in unavailable:** show the fixed Protected example only if sign-in works. Say the live model is unavailable; do not silently substitute fixed text for a model result. If it does not, use the separate labelled claim example and describe the intended Playground, not a live result.
- **Pending request:** keep the original tab and request key. Do not submit a new key or press retry without investigation; retry can start a call if no reservation was created. See `docs/HOSTED_DEMO.md`.
- **Speech unsupported or permission denied:** type the question or use the fixed example buttons. Playback may also be unavailable; do not claim speech was heard.
- **Claim link missing after restart:** reopen `/claims/new` and explicitly identify it as a separate simulation. No old SQLite data is guaranteed to persist.

## Handoff and pending verification

The user reports that voice worked on their device before this redesign; retest the revised deployment. No partner rehearsal, backup recording, Vapi integration, hosted benchmark, end-to-end Playground-to-claim workflow, or independent product/security/insurance review has been established. Check the deployed revision and final smoke results before using this script. Dispose of or secure the synthetic database and revoke temporary demo access after the event.
