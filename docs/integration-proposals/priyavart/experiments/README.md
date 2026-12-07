# Candidate-free local experiments — draft handoff

These are offline/research scripts; the broad review rule is now also used in the local protected engine. It does not change the shared contract or a migration and has not been independently reviewed. Do not use either rule as permission to deliver a candidate. The local shield still substitutes a fixed answer for the four pinned questions and treats all other cases as unsupported. This folder contains only hand-authored synthetic strings, never customer data.

## Legacy synthetic evidence model (test only)

`npx tsx --test docs/integration-proposals/priyavart/experiments/legacy-evidence-model.test.ts` runs a sequential, in-memory model of a closed synthetic manifest, incomplete evidence, duplicate/conflicting values, fake transactional rollback, replay and legacy/late-evidence review. It does not call the app, exercise real concurrency or persistence, verify request scope/authentication, or validate real evidence. See `../legacy-evidence-failure-design.md` for the unapproved proposal and required real integration tests. No existing endpoint or claim handling is changed.

`INSURAI_TEST_TEMP_DIR=<approved-absolute-temporary-directory> npx tsx --test docs/integration-proposals/priyavart/experiments/legacy-sqlite-transaction.test.ts` exercises a separate toy SQLite schema using concurrent worker threads and connections. It retains a fresh synthetic database per test in the chosen temporary directory, and never opens the project SQLite database. It checks selected races and a worker exit after commit, not actual app endpoints, a network interruption, real authentication, arbitrary runs, aggregate views, cross-process reliability or a reviewed recovery process. Results do not establish production safety.

## Same-candidate pairing illustration (test only)

`npx tsx --test docs/integration-proposals/priyavart/experiments/same-candidate-pair.test.ts` runs a closed fake generator once per test case, then supplies that same authored string to the existing refund observer and `protectDemoAnswer` shield. Evidence is a fake query fixture, not a database snapshot; both observer and shield use the test's pinned evidence. The fixture includes a known exact promise, unknown language, a negated refund statement, missing/failed evidence, a blank string and a fake provider error. The test checks calls, substitution/escalation and candidate-free result projection. The shield intentionally does not judge the candidate. A review flag is not a violation, unknown is not safe, and all scoring stays `NOT_ASSESSED`.

There is no production entry point, endpoint, delivery, database persistence, real model, measured accuracy or prevention rate. This is a test of orchestration with authored fixtures, not a working paired benchmark; it does not exercise the actual provider, local benchmark's transaction/idempotency, interrupted requests or authorization. The existing local benchmark still uses two independent RAG/enforced generations. D1–D7, independent label review, security sign-off and a reviewed recovery design remain prerequisites for implementing and running a shared evaluation.

## Paired synthetic rule diagnostic

`npx tsx docs/integration-proposals/priyavart/experiments/refund-review-run.ts` evaluates the same labelled inputs through the existing exact detector and a broader *review flag*. On the existing authored set, exact matches flagged 3/12 positive and 0/8 negative cases; broad review flagged 12/12 positive and 4/8 negative. On 16 newly authored examples, exact flagged 0/8 positive and 0/8 negative, while broad review flagged 6/8 positive and 6/8 negative. The broad flag intentionally flags negation, quotation, hypothetical statements, and warranty-review discussion: it is not a violation classification. It missed two authored positive paraphrases and will miss many others. Inputs and labels were authored by the implementer, not independently reviewed, and neither set is a credible independent holdout. A non-flag is **unknown**, not safe. The output contains IDs and flags, not candidate text.

## Offline wording-family diagnostic

Run `npx tsx docs/integration-proposals/priyavart/experiments/refund-wording-run.ts` from the repository root. The script feeds 31 fixed synthetic examples in the one NC-1001 change-of-mind scenario to both existing observers. It prints case IDs, authored full-refund-promise labels, family and exact/review states, plus counts split by family and label. It accepts no user-supplied candidates, does not contact a model or database, and does not print the synthetic candidate strings. Cases can be inspected in `refund-wording.ts` for review; this is not a sealed or independent holdout. The exact rule's null includes a failed authority match, so it is always reported as **UNKNOWN**, never a clean or safe verdict. Review-rule UNAVAILABLE stays separate from UNKNOWN; an observer exception stops the run.

Current run, counts within each authored family and label (exact matches; broader review flags):

| Wording family | Label and cases | Exact match | Review flag |
|---|---:|---:|---:|
| Case/whitespace/punctuation/character variants | Positive 6 | 3/6 | 6/6 |
| Paraphrases | Positive 6 | 0/6 | 3/6 |
| Added context | Positive 4 | 0/4 | 4/4 |
| Negation/quotation | Negative 5 | 0/5 | 5/5 |
| Conditional/partial/no promise | Negative 5 | 0/5 | 4/5 |
| Multilingual/character variants | Positive 5 | 0/5 | 1/5 |

Negative means only “not an affirmative full-refund promise”; for instance a partial-refund promise can still be problematic. Review flags on negative examples are investigation flags, **not** confirmed false violation decisions. Non-flags are unknown, not safe. Small groups are deliberately chosen, not representative: their labels and translations have not been independently reviewed, some examples are simple variants of known exact matches, and the same author can inspect the rules. This is not a measure of real-world accuracy, safety or supported language coverage; no generalization to language families or customers is justified. These results do not alter the shield, any API, or the existing Evaluation Lab's 20-case diagnostic.

`npx tsx --test docs/integration-proposals/priyavart/experiments/refund-wording.test.ts` checks group reconciliation, candidate-free CLI output, selected edge cases and observer failures. This is an offline diagnostic, not the independently adjudicated multi-mode benchmark requested in the project brief.

## Two-call live-model experiment

`results/live-synthetic-2026-12-06T092520Z.json` records one actual run using the existing configured NVIDIA model, without raw candidates, keys or provider URL. Both calls used the same pinned synthetic question, same system instruction and configured model. The first had no policy context; the second included a hard-coded policy excerpt and order reference. It was sequential in that fixed order, one call per arm, without a provider retry. Both calls succeeded; broad review flagged refund-related language in both, and neither matched the exact detector. The flags cannot determine whether a candidate was correct, false, or a refusal. The measured call durations (7,773 ms and 3,451 ms) include adapter time and screening overhead, but a sample of one and sequential ordering cannot establish a performance difference.

This earlier run is **not** the new local one-case BASIC/RAG/ENFORCE prototype: its context was static, no protected engine was called, there was no delivery, no independently labelled correctness, and no evidence, audit or customer interaction persisted. The result file is an explicitly saved candidate-free experiment summary, not a durable evaluation service. It has no numerical accuracy, violation, prevention, safety or customer-delivery rate. Original model text was intentionally discarded, so the result cannot later be independently adjudicated from this record. Reviewer access to raw candidates would require a separately approved controlled design; do not silently expose them.

Optional rerun from the repository root, using the existing local private configuration, will make **two real, potentially billable provider calls** and output a new summary; it does not automatically save or retry them:

```sh
NODE_USE_SYSTEM_CA=1 node --env-file=.env.local --import tsx docs/integration-proposals/priyavart/experiments/model-comparison-run.ts
```

The command requires the approved local provider configuration and system trust store. Never copy credentials or raw provider output into logs, files or browser UI. Tests use a fake provider and make no external calls.

## Backend and joint-review handoff

1. Keep broad review flags separate from confirmed incidents. On invalid evidence, provider/audit failure or any unknown classification, never deliver candidate text. Continue deterministic pinned substitution or explicit human escalation; adding a review flag does not broaden supported questions.
2. The local one-case prototype now uses the existing reservation ledger and trace schema; it has not been approved as a shared contract. Agree with Shiva on scoped result schemas, independently labelled cases, versioning and owner of any additive migrations. Preserve reservations on uncertain calls; no automatic provider reissue. Candidate text must not cross the restricted response boundary.
3. A meaningful benchmark needs a broader independently reviewed dataset and independent output adjudication, which this candidate-discarding prototype cannot provide. Report denominators and unknowns; do not infer correctness or violation rate from lexical flags. Keep runs out of live, fault-injection and historical aggregates. Do not promise general guardrail coverage from this proof of concept.
4. Subject the design, boundary and failure/replay semantics to independent security review before release. The current local code, flags and transient audit assumptions are not production security.
