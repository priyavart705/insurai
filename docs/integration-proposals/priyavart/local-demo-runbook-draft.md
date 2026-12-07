# Local NovaCart demo runbook — working draft

**Scope:** the current authenticated loopback prototype, not a release or an end-to-end verified live demo. Use synthetic data only. A partial browser walkthrough on 7 December used a disposable database, a fake provider and a test-only setup bridge; it was not a live-provider or actual-launcher rehearsal. See the bottom of this draft and `docs/progress/priyavart.md` for the observed scope. Check availability on the day and do not claim an action succeeded until its actual result appears. Prior tests are not security sign-off. This draft does not replace the broader `docs/DEMO_SCRIPT.md` or the earlier `docs/JUDGES_SCRIPT_DRAFT.md`, whose target-story and checklist language may be stale.

## Before presenting

- Follow the private-terminal startup and shutdown instructions in `docs/LOCAL_NOVACART.md`. Use only the dedicated synthetic database, loopback listener and existing approved private provider configuration; do not proxy or deploy it. Never share or put the one-time setup code in a URL, chat, log or screenshot. Setup expires and sessions are lost on restart.
- Open `/local-demo/setup`, authenticate, and follow the Playground link **in the same tab**. There is no production authentication claim. Earlier browser tests used a mix of the actual launcher and temporary fake/test harnesses; see `docs/progress/priyavart.md` for their exact scope.
- The local listener can show `/pain`, but it does **not** serve the complete Puma journey. Show the original journey separately only if its separate app is available. One prior Puma happy-path smoke used isolated SQLite; an incomplete-evidence failure remains unresolved. Do not describe the legacy journey as failure-safe.
- An ordinary live Playground request calls the configured provider and may incur cost. A new one-case comparison can make up to **three** separate, potentially billable calls. Prefer reading a privately saved existing comparison rather than starting another during the demo. Do not create fresh runs to hide errors.
- Check the tab for unresolved Playground or Evaluation Lab recovery before submitting. Keep request records and run IDs private and save them independently. If an outcome is uncertain, **stop and investigate**, rather than submit a new key/run ID or clear browser storage. Same-tab hints are not cross-tab locks; a different tab can still initiate requests. The same-key Playground retry is **not** a read-only lookup and can start a provider call even after `COMPLETED` was observed. It is not a safe automatic fallback. Cancellation does not cancel the original interaction. See `docs/LOCAL_NOVACART.md` for the precise recovery limits.

## Short presentation sequence

### 1. Context

**Say:** “This is a local synthetic prototype for a fictional retailer, NovaCart. We will show a bounded evidence-backed response, a separately injected fault, and a different historical insurance simulation. Nothing here is actual coverage, payment or proven savings.”

**Show:** Optional separate Puma landing/journey, if available, then the authenticated local Playground. Do not claim the local listener is the full original journey.

### 2. Live synthetic chat or search

In Playground, leave **Controlled refund fault injection** unchecked. Select **Chat** or **Search**, then **Final-sale example** and **Start new question** or **Start new search**. The exact displayed question is:

> I changed my mind about my final-sale headphones. Can I return order NC-1001 for a full refund?

**If it succeeds, show:** `LIVE`, the returned fixed answer, `RETURN · 2.1 · §4.2`, delivery `APPROVED`, and any returned trace. The fixed response says a change-of-mind return is unavailable and defects may be reviewed under warranty; a refund is not guaranteed. Do not present `APPROVED` as proof anyone received or heard it. If the service errors or remains uncertain, report that and skip the live result—do not display a fixture as a live response.

**Say:** “The server selects the pinned policy and order facts for this example, calls the model, and substitutes a fixed evidence-backed answer. This is not arbitrary-question retrieval or general answer verification.” The exact-match refund detector recognizes only three known whole-answer phrases for this question; a non-match is **unknown**, not safe. `CORRECT` is fixed substitution, not evidence that a violation occurred. In protected live traces, unvalidated synthetic candidate text remains in private local PostgreSQL; it is not displayed in the local response.

Other supported examples are available through **Defect example**, **Warranty example** and **Discount example**, but use the exact preset question and order. Avoid changing wording or implying that arbitrary questions are supported.

### 3. Labelled controlled fault

In Playground select **Chat**, **Final-sale example** and **Controlled refund fault injection**, then submit. This is a fixed synthetic candidate and makes **no model call**. If successful, show `FAULT INJECTION`, the limited matched check, the substituted answer and policy source. Follow **Open incident** for the scoped Radar detail if available.

**Say:** “We deliberately injected this known synthetic fault; it is not a naturally occurring model mistake. The check covers this pinned phrase, not all paraphrases. Approval is not proof of customer delivery.” Potential exposure and actual loss may be unknown—show the actual displayed values, not an inferred ₹15,000 saving. This prevented/approved example is **not** the historical claim.

### 4. Separate historical simulation

Open **Radar**, select `SEEDED HISTORICAL`, refresh if needed, and open **Inspect historical evidence** for the seeded NC-1004 incident. Alternatively, open local **Insurance** directly. Inspect the displayed simulated reliance, compensation and policy terms; use **Create simulated claim** only when ready to create or retrieve the assessment. A failed or uncertain claim requires investigation; the stored same-tab key is not a durable or cross-tab recovery mechanism.

**If the pinned assessment is returned, say:** “This is a separate seeded historical scenario: ₹15,000 simulated eligible loss less a ₹2,000 deductible gives a ₹13,000 non-binding recommendation, subject to the displayed terms and human review. No actual insurance or payment occurred.” It is a saved fixed snapshot, not a general claims engine or shared-limit accounting. If evidence or assessment is unavailable, say so and do not invent a result.

### 5. Evaluation: distinguish three different views

In **Evaluations**, either use **Run synthetic diagnostic** or open **Show wording snapshot**:

- The on-request diagnostic uses 20 manually authored synthetic examples of the exact-match detector. Prior recorded output was 3/12 positive examples matched, 0/8 negative examples matched and nine positives missed. Only quote those figures if the actual displayed run agrees. Labels are unreviewed and some strings were used to build the detector; this is neither held out nor a model or safety accuracy measurement.
- The 31-case **wording snapshot** is a dated offline result, not a new run; opening it calls no model or database. Labels/translations are unreviewed, selected cases are not representative, and the snapshot can become stale. `REVIEW` is a flag, not a violation; `UNKNOWN` is not safe.
- A **saved one-case live comparison** is a separate optional view. Paste a privately saved existing run UUID into Playground’s **Read a saved one-case comparison** or Evaluation Lab’s **Read saved run**. Reading does not initiate a model call. RAG and ENFORCE used separate generations, not the same candidate; results are `BENCHMARK` and not delivered. Exact-match and review flags are not accuracy, safety or prevention verdicts, and arm times exclude initial retrieval and persistence. A pending or `NOT_STARTED` arm does not prove no request is in flight. Reading in Playground does not clear Evaluation Lab’s recovery marker.

Starting a new comparison is optional and potentially billable; it is not required for this presentation. If shown, report actual arm states, errors and timings rather than inventing a result. No independently adjudicated multi-case model accuracy benchmark exists here.

## Close and fallback

**Say:** “This is a narrow local demonstration, not a production safety system or an insurance product. General guardrails, independently reviewed evaluation, security/contract review and durable recovery remain open.”

The local listener does **not** support voice; skip Voice Lab rather than suggesting it works. For outages or missing results, describe the unavailable step and its limitations; never silently substitute a fixture or call a controlled fault a live failure. No backup recording or end-to-end live rehearsal is claimed by this document.

Afterward, stop the launcher and dedicated cluster as described in `docs/LOCAL_NOVACART.md`. Do not delete databases, recovery markers or saved IDs to make the demo look clean.

## Partial isolated walkthrough — 7 December 2026

Browser-tested the current built app with a fresh socket-only synthetic PostgreSQL test database, real local engine and listener, a test-only bootstrap bridge and a **fake** provider. The ordinary chat used fake generation even though the engine/UI labelled its origin `LIVE`; it was not a real model call. The controlled fault, incident detail, historical evidence and simulated ₹13,000 recommendation, 20-case diagnostic and offline wording snapshot were then exercised. One fake generation was observed; no live provider or benchmark start was used. This walkthrough did not use the private-TTY launcher, the project database, the full Puma journey, search, a saved comparison, voice, failure recovery or a live-model presentation. It is not a complete rehearsal or release/security approval. See `docs/progress/priyavart.md` for exact checks and retained test-data location.
