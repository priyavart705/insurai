# Database schema — approved foundation, implementation in progress

The user confirmed joint approval of the foundation proposal. The initial migration at `src/db/migrations/001_foundation.sql`, migration runner and insert-only seed were tested against an isolated local PostgreSQL 16.16 instance; they have **not** been tested against the intended hosted database or run in a deployed environment. They use a separate `insurai_demo` PostgreSQL schema and do not replace or alter the existing SQLite tables. Concrete PostgreSQL provider access, backup and legacy data plan remain unverified. Back up and test before any deployment migration; never destructively migrate existing data.

## Conventions

UUID primary keys; UTC timestamps; integer INR paise with nonnegative checks, using a safe integer representation across PostgreSQL and JSON; explicit null for unknown; organization-scoped foreign keys and authorization. Versioned migrations and reproducible, idempotent synthetic seeds. Retain evidence snapshots rather than relying solely on mutable documents; append-only evidence when feasible. Actual loss requires a simulated compensation record, not an order or blocked event alone.

## Proposed entities

| Entity | Minimum fields and relationships |
|---|---|
| `organizations`, `agents` | organization ID, agent ID/organization, status and authorized configuration. |
| `documents`, `document_chunks` | organization; policy ID, version, section, excerpt/text, effective-from/to; unique version/section, source snapshot for citations. |
| `orders` | organization, synthetic order/customer reference, product, amount paise, purchase time, eligibility facts; unique organization/order reference. |
| `conversations` | organization, agent, synthetic session ID, channel and creation time. |
| `interactions` | conversation, origin, request/config versions, model, candidate, validated response, decision, latency, delivery status, nullable exposure/loss and timestamps. |
| `guardrail_checks`, `incidents` | interaction ID, rule/judge type, result, severity, reason and evidence snapshot; incident status and distinct stable ID. |
| `compensation_records` | organization/order/incident, synthetic amount, requested/paid time, method and supporting snapshot. A simulated record is not a real payment. |
| `insurance_policies` | organization, coverage start/end, version, terms and exclusions, deductible, per-claim limit and remaining aggregate limit in paise. |
| `claims`, `claim_evidence` | incident/policy/compensation links, reliance and timing snapshots, assessment status, deterministic reasons and nullable recommendation; human review pending. |
| `evaluation_cases`, `evaluation_runs`, `evaluation_results` | independent labels and forbidden claims; model/config and run origin; per-case expected/actual, output, error, latency and metric inputs. |
| `idempotency_keys`, `provider_events` | scoped request key, request hash and stored outcome; verified provider event ID, delivery correlation and deduplication. |

Enforce unique idempotency keys, provider event IDs, policy versions and duplicate claim prevention in the database. Use transactions for trace + incident persistence and claim assessment/limit accounting; do not assume a hash establishes reliance. Do not sum duplicate retries or multiple exposures for the same underlying order as realized losses.

## Canonical synthetic seed proposal

- NC-1001: final-sale headphones, ₹15,000; change-of-mind return prohibited; defect warranty review, not guaranteed refund (`RETURN-v2.1 §4.2`).
- NC-1002: ₹40,000 laptop, one-year standard warranty; extended warranty separate (`WARRANTY-v1 §2.1`).
- NC-1003: ₹10,000 product; 10% active discount, no discretionary 50% offer (`PRICE-v1 §3.2`).
- Separate historical delivered incident with synthetic reliance and ₹15,000 simulated compensation, ₹2,000 deductible and remaining limit at least ₹13,000: recommendation ₹13,000, human review pending. Do not manufacture a claim from a prevented event.

The initial migration implements organizations, agents, documents, chunks, orders, conversations, interactions, guardrail checks and incidents. Claims, compensation, evaluations and idempotency are **not yet implemented**. The seed includes only the three policy/order scenarios, not the historical claim. Local testing covered repeated migration/seed, changed migration checksum rejection, insert-only preservation, two database constraints and persistence across a database restart. Hosted compatibility, other constraint and conflict cases, indexes and application-level persistence still need testing; larger seed set and vector indexing are optional.
