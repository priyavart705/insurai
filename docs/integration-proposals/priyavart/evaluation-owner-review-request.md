# Owner review request — evaluation contract

**Joint-review draft; not sent or jointly approved.** On 7 December 2026 the user reported reviewing this handoff and D1–D7 and said they were correct. That review did not specify final endpoint names, owners, reviewer assignments or concrete budgets; the record below is not an invented set of decisions. Shiva's review, independent case and security reviews, and the implementation gates remain pending. Review `evaluation-review-draft.md` and `evaluation-case-inventory-draft.md`. The local one-case prototype runs real model calls but does not adjudicate correctness. Its saved outputs cannot be retroactively reviewed because candidates were discarded; its RAG and ENFORCE arms use separate generations. No coverage, prevention, accuracy or delivery rate follows from these runs.

## Ready-to-share handoff (unsent)

**To:** Priyavart and Shiva; independent case and security reviewers to be assigned by the owners.
**Subject:** Decisions needed before a credible InsurAI evaluation

Please review `docs/API_CONTRACTS.md`, this decision record, `evaluation-review-draft.md` and `evaluation-case-inventory-draft.md`. The local one-case comparison is exploratory: its RAG and enforced arms use separate generations, its flags are not correctness labels, and its discarded candidates cannot be retrospectively adjudicated. Local protected live traces are a separate path and currently retain unvalidated synthetic candidates privately; this also needs security review.

Please record an explicit decision, accountable reviewer and date for each of D1–D7 below; resolve the endpoint/ownership mismatch together; and assign independent case/label and security reviewers. The backend owner should identify the migration and uncertain-outcome resolution owners after agreement. Please identify any blockers or disagreements rather than inferring approval from the draft. The acceptance gates and proposed candidate-free process are in the review draft; no actual candidate text, credentials or customer data should be shared in this handoff.

There is now a **test-only, fake-provider pairing illustration** under `experiments/same-candidate-pair.test.ts`: one hand-authored fixture is passed to both an existing observer and the existing deterministic shield. It is not wired to the local benchmark, makes no live calls, persists nothing, does not measure prevention or accuracy and is not a proposed shared contract. It does not resolve D4 or substitute for independent review.

**Requested reply:** decisions/owners/dates for D1–D7, reviewer assignments, unresolved issues and the next agreed implementation scope. No deadline or approval is assumed by this draft.

## Decision record to complete after actual review

| ID | Question | Decision / accountable reviewer / date |
|---|---|---|
| D1 | Which start/read paths and request/response semantics should be shared? Who owns them? | Pending |
| D2 | How will case, evidence, rubric, model and configuration versions be frozen and identified? | Pending |
| D3 | Is candidate-free deterministic scoring acceptable for limited claims? Who reviews its abstention behavior? Any candidate access needs separate explicit user authorization and security review. | Pending |
| D4 | How do we pair RAG and ENFORCE over the same candidate, distinguish repeated independent generations, and define comparable timings? | Pending |
| D5 | Who owns migrations, replay semantics and operator investigation for unknown outcomes, without automatic reissue? | Pending |
| D6 | Who independently reviews cases and labels, adjudicates disagreements and freezes the holdout? What evidence and denominators are required? | Pending |
| D7 | What authentication, candidate isolation, non-delivery, time, concurrency and cost limits are approved for a synthetic run? | Pending |

## Concrete review deliverables

- **Owners:** Record explicit D1–D7 decisions and the compatible shared contract/migration owner. Resolve the current endpoint mismatch rather than interpreting this draft as agreement. Do not modify shared types or schema until both owners agree.
- **Independent case reviewers:** Review synthetic evidence and proposed labels without relying on detector output; identify contradictions, ambiguities and holdout contamination. Record reviewer identities and disagreements only after real review. The 20-family inventory is not a labelled dataset.
- **Independent security reviewer:** Review the actual code and deployment boundary: candidate handling and logging, process isolation, authorization, abuse limits, retention, unknown-state investigation and candidate-free read projection. Identify blocking findings and retest fixes. Current TTY loopback demo is not a production security boundary.
- **Implementation after approval:** Backend owner implements the agreed versioned contract, pairing, scorer and persistence; frontend renders only verified candidate-free outcomes, unknowns and explicit denominators. Run the reviewed benchmark only after the named gates are met.

## Release boundary

Until these reviews occur, display only the current one-case diagnostic with its warnings. Preserve the existing Puma journey, separate origins and fail-closed fixed substitution. Never send model candidates, secrets, real customer data or simulated insurance amounts as real payments to reviewers. A new billable run is a conscious operator action, not recovery of an earlier one. This draft itself does not send a review request or authorize deployment, push or external accounts.
