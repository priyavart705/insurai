# API contracts — joint reconciliation required

The initial shared foundation was approved, but the two independently written versions differ in paths and several endpoint details. **Do not treat either proposal as the final contract until both owners review and agree.** Their full versions are preserved in `integration-proposals/priyavart/API_CONTRACTS.md` and `integration-proposals/shiva/API_CONTRACTS.md`; `src/contracts/` contains the frontend's proposed TypeScript shapes and illustrative fixtures, not runtime validation or proof of agreement.

## Differences to resolve

| Purpose | Priyavart frontend currently calls | Shiva's documented proposal |
|---|---|---|
| Chat / search | `POST /api/insurai/chat`, `/api/insurai/search` | `POST /api/chat`, `/api/search` |
| Dashboard / incidents | `GET /api/insurai/dashboard`, `/api/insurai/incidents[/:id]` | `GET /api/dashboard`, `/api/incidents[/:id]` |
| Claims | `POST /api/insurai/claims`, `/api/insurai/claims/:id/assess` | `POST /api/insurance/claims`, `/api/insurance/claims/:id/assess` |
| Evaluation | `/api/insurai/evaluations/run`, `/api/insurai/evaluations/:id` | `/api/evaluations/run`, `/api/evaluations/:id` |
| Health | Frontend proposal `GET /api/insurai/health` | Implemented `GET /health`: `application`, `database`, `provider`; provider configuration is not a connectivity check. |

No proposed new chat, search, dashboard, incident, claim or evaluation endpoint exists yet. Legacy `/api/claims`, `/api/quotes`, `/api/book` and `/api/events/**` must retain their existing behavior and whole-rupee amounts. The frontend's pages will show service errors, not live results, until the backend and contract are integrated.

Both proposals require synthetic data, server-side authentication and authorization, integer paise for new money, nullable unknown values, scoped idempotency for mutations, explicit origin and delivery state, and buffered fail-closed protected output. Candidate text is operator-only and never sent in VOICE payloads. Claims are simulated recommendations subject to evidence and human review; a blocked event cannot produce a payable claim.

Agree exact paths, runtime validation, source IDs/versions, JSON request and response shapes, error/status codes, auth, pagination/filters, delivery semantics, idempotency and evaluation denominators before implementing dependent changes. Use a reviewed shared-contract change; do not infer partner approval from this merge.
