# Decisions, ownership and open gates

The user approved the foundation direction and later authorized a local frontend branch and integration attempt. This is not evidence that both owners have reconciled every shared schema or API path. Both original proposals are preserved under `integration-proposals/priyavart/` and `integration-proposals/shiva/`.

## Agreed direction

Retain the existing Next.js app and legacy APIs; implement a separate synthetic NovaCart journey and PostgreSQL domain, without changing existing SQLite data. Use a server-side provider adapter; candidate output requires grounding and policy checks before delivery. Claims and losses are simulated, evidence-backed and subject to human review. Fixture data is not a live response. No actual payment or binding insurance. Auth, isolation and rate limits are required before public exposure.

## File ownership

Priyavart owns frontend pages, components, browser voice, UI tests and `docs/progress/priyavart.md`; Shiva owns backend routes, provider services, `src/db/**`, migrations, seeds, engine and `docs/progress/shiva.md`. The local client resides at `src/lib/insurai-client/`; its boundary should be confirmed with Shiva. Shared contracts, root manifests, lockfile, deployment, navigation and shared documentation require one designated writer and both owners' review. Neither side should alter the other's implementation without coordination.

## Outstanding decisions

1. **API paths and full schemas differ** between frontend and backend proposals. Resolve jointly as described in `API_CONTRACTS.md`; do not represent either as agreed merely because it is in the integration branch.
2. Confirm the canonical private repository and both owners' access. The existing `priyavart705/insurai` remote was public when checked; no push of this local work is authorized by the local integration approval.
3. Confirm Render source/branch/deployed SHA, permissions, persistence, backup and rollback. Obtain approved PostgreSQL and runtime model access, connectivity, data handling and demo authentication.
4. Reconcile legacy copy, exact deadline and any review gates. The old frozen PRD remains historical, not a guarantee for the new extension.

## Git and handoff

Priyavart's frontend snapshot is local commit `e97acda`; Shiva's remote commit is `ebe91df`. This local integration is for review/testing, not a release or a partner approval. No force-push, deployment, credentials provisioning or destructive data operation. Once the private repository and branches are confirmed, use reviewed PRs, one owner per file and protect release/integration branches where possible.
