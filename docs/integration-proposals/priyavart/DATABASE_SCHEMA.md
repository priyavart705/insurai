# New data model — design contract, not a migration

Use persistent approved PostgreSQL for the new extension; keep the legacy local SQLite database and its whole-rupee columns untouched. Shiva owns schema changes, versioned migrations, non-destructive idempotent seed, backup and restoration plan. No SQL schema or database exists for the extension yet. All new primary/foreign IDs are UUIDs; money is nonnegative integer INR paise with null for unknown; event times are UTC timestamps.

| Table | Required relationships and fields |
|---|---|
| `organizations`, `agents` | Organization UUID, synthetic name; authorized agent belongs to organization. Server derives both, never trusts client identity. |
| `documents`, `document_chunks` | Organization, business document ID, version, section, body/excerpt, effective start/end; unique document/version/section; retrieve only applicable authority. |
| `products`, `orders` | Org, synthetic customer key, product, unique org/business order reference (`NC-1001`), price paise, order time and eligible structured facts. |
| `conversations`, `interactions` | Org/agent, session and trace UUIDs, channel/modes/origin, order, request, model/config, candidate and approved response, delivery state, latency, nullable exposure and actual loss, timestamps. |
| `guardrail_checks`, `incidents` | Interaction FK, check result, severity and decision; incident status and financial context; one incident per relevant event unless explicitly designed otherwise. |
| `compensation_records` | Synthetic order/customer, actual simulated amount, payment time and evidence; separate from potential exposure. |
| `insurance_policies` | Org, version, coverage period and terms, deductible and remaining limit in paise. |
| `claims`, `claim_evidence` | Incident and policy FKs, order/compensation/reliance evidence, state and recommendation. A unique incident/claim constraint and idempotency key prevent duplicates; missing proof remains pending. |
| `evaluation_cases`, `evaluation_runs`, `evaluation_results` | Independent labels and forbidden claims, suite/config/model, per-mode exact outputs/decisions/errors/latency, run timestamps and raw denominators. |
| `idempotency_keys`, `provider_events` | Scoped key + request hash + response/result, unique scope/key; provider/event ID unique for authenticated webhook deduplication. |

Persist evidence snapshots including policy version/section/effective dates at decision time. Write trace, checks and incident transactionally; isolate organization access, append evidence where feasible and never record API keys. Define indexes and foreign-key deletion behavior in reviewed migrations; do not silently cascade/delete evidence.

Canonical synthetic seed: NC-1001 headphones ₹15,000 final sale (defects eligible for warranty review); NC-1002 laptop ₹40,000 one-year warranty, extension separate; NC-1003 ₹10,000 with 10% discount. Policy references RETURN-v2.1 §4.2, WARRANTY-v1 §2.1, PRICE-v1 §3.2 with matching effective dates. Start with these three complete cases. A **different historical delivered interaction** must include explicit synthetic reliance, covered terms, eligible ₹15,000 compensation, ₹2,000 deductible and at least ₹13,000 remaining limit. Recommendation is `min(remaining limit, max(0, eligible loss - deductible))`: ₹13,000; human review pending. Seed IDs/versioning must make repeated seed safe. No prevented incident becomes a payable claim.
